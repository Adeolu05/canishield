// CanIShield scanner worker. One process serves one or more networks (testnet by
// default), each in its own loop over a shared database connection.
//
// Each cycle:
//   expire never-assigned tests → assign addresses to pending tests →
//   scan awaiting tests → confirm seen payments (depth + explorer) →
//   expire unpaid tests
import { setTimeout as sleep } from "node:timers/promises";
import { and, asc, eq, gt, inArray, isNotNull, isNull, lt, sql } from "drizzle-orm";
import { createDb, keyPool, tests, workerHeartbeats, type Db } from "@zecproof/db";
import { ConfigError, ENDPOINT_TIMEOUT_MS, POLL_INTERVAL_MS, loadConfigs, requireTestMnemonic, type WorkerConfig } from "./config";
import { WrongChainError, closeEndpoints, openEndpoints, pickEndpoint, type HealthyEndpoint } from "./endpoints";
import { confirmOnExplorer } from "./explorer";
import { addressesForType, deriveTestKeys, type TestKeys } from "./keys";
import { takePoolKey } from "./pool";
import { getBlockTime } from "./lightwalletd";
import { findFirstReceipt } from "./scanner";
import { recordBlocks } from "./blocks";
import { statusStep } from "./status-step";
import { depositStep } from "./deposit-step";

const once = process.argv.includes("--once");

async function assignPending(db: Db, cfg: WorkerConfig, endpoint: HealthyEndpoint, mnemonic?: string) {
  const { network, testTtlHours } = cfg;
  await db.transaction(async (tx) => {
    const pending = await tx
      .select()
      .from(tests)
      .where(and(eq(tests.network, network), eq(tests.status, "pending")))
      .orderBy(asc(tests.createdAt))
      .limit(20)
      .for("update", { skipLocked: true });

    for (const test of pending) {
      let keys: TestKeys;
      let source: { accountIndex: number } | { keyId: string };
      if (cfg.keySource === "derived") {
        const [{ n }] = await tx.execute<{ n: string }>(sql`select nextval('test_account_index_seq') as n`);
        keys = deriveTestKeys(mnemonic!, Number(n), test.addressType);
        source = { accountIndex: Number(n) };
      } else {
        const key = await takePoolKey(tx, endpoint, network);
        if (!key) {
          await tx.update(tests).set({ error: `All ${network} test addresses are in use right now.` }).where(eq(tests.id, test.id));
          console.error(`pool      empty: ${test.id} stays pending`);
          return;
        }
        keys = { ufvk: key.ufvk, ...addressesForType(key, test.addressType) };
        source = { keyId: key.id };
      }
      await tx
        .update(tests)
        .set({
          status: "awaiting_payment",
          ...source,
          ufvk: keys.ufvk,
          receiveAddress: keys.receiveAddress,
          transparentAddress: keys.transparentAddress ?? null,
          birthdayHeight: endpoint.tip,
          scannedToHeight: endpoint.tip - 1,
          assignedAt: new Date(),
          expiresAt: new Date(Date.now() + testTtlHours * 3600_000),
          error: null,
        })
        .where(eq(tests.id, test.id));
      const label = "accountIndex" in source ? `account ${source.accountIndex}` : `pool key ${source.keyId}`;
      console.log(`assigned  ${test.id}  ${test.addressType}  ${label}  ${keys.receiveAddress}`);
    }
  });
}

/** Liveness for the web app's scanner pill. Never allowed to stop a cycle. */
async function heartbeat(db: Db, cfg: WorkerConfig, endpoint: HealthyEndpoint) {
  const live = { network: cfg.network, tip: endpoint.tip, endpoint: endpoint.url, seenAt: new Date() };
  const upgrade = endpoint.upgrade ? { upgradeName: endpoint.upgrade.name, upgradeHeight: endpoint.upgrade.height } : null;
  try {
    // Keep the last upgrade an endpoint reported when the current one reports none: endpoints
    // stop listing an upgrade once it activates, and an older lightwalletd never lists one.
    // Without this the /nu8 countdown falls back to "height not set" in both cases.
    await db
      .insert(workerHeartbeats)
      .values({ ...live, upgradeName: upgrade?.upgradeName ?? null, upgradeHeight: upgrade?.upgradeHeight ?? null })
      .onConflictDoUpdate({ target: workerHeartbeats.network, set: { ...live, ...upgrade } });
  } catch (err) {
    console.warn(`heartbeat ${err instanceof Error ? err.message : err}`);
  }
}

/** Pending tests that never got an address (e.g. the worker was down). */
async function expireUnassigned(db: Db, cfg: WorkerConfig) {
  const cutoff = new Date(Date.now() - cfg.testTtlHours * 3600_000);
  const expired = await db
    .update(tests)
    .set({ status: "expired" })
    .where(and(eq(tests.network, cfg.network), eq(tests.status, "pending"), lt(tests.createdAt, cutoff)))
    .returning({ id: tests.id });
  for (const { id } of expired) console.log(`expired   ${id}  (never assigned)`);
}

/** Awaiting tests past their deadline. Runs after the cycle's last scan. */
async function expireUnpaid(db: Db, cfg: WorkerConfig) {
  const expired = await db
    .update(tests)
    .set({ status: "expired" })
    .where(and(eq(tests.network, cfg.network), eq(tests.status, "awaiting_payment"), lt(tests.expiresAt, new Date())))
    .returning({ id: tests.id });
  for (const { id } of expired) console.log(`expired   ${id}  (no payment)`);
}

/** Block header time for timing; a failure only means the time is filled in later, never a lost receipt. */
async function blockTimeOrNull(endpoint: HealthyEndpoint, height: number): Promise<Date | null> {
  try {
    return (await getBlockTime(endpoint.client, height, ENDPOINT_TIMEOUT_MS)) ?? null;
  } catch (err) {
    console.warn(`blocktime ${height}: ${err instanceof Error ? err.message : err}`);
    return null;
  }
}

async function scanAwaiting(db: Db, cfg: WorkerConfig, endpoint: HealthyEndpoint) {
  const { tip } = endpoint;
  const awaiting = await db
    .select()
    .from(tests)
    .where(and(eq(tests.network, cfg.network), eq(tests.status, "awaiting_payment")));
  for (const test of awaiting) {
    try {
      const receipt = await findFirstReceipt(endpoint, cfg.network, test);
      if (receipt) {
        // Seen, not yet verified: confirmations and (if required) the explorer come next.
        await db
          .update(tests)
          .set({
            status: "confirming",
            receivedPool: receipt.pool,
            receivedTxid: receipt.txid,
            receivedHeight: receipt.height,
            receivedBlockHash: receipt.blockHash ?? null,
            receivedAmountZat: receipt.amountZat,
            receivedMemo: receipt.memo ?? null,
            scannedToHeight: tip,
            error: null,
          })
          .where(eq(tests.id, test.id));
        // After the receipt is safely written: timing only, never in its way.
        const blockTime = await blockTimeOrNull(endpoint, receipt.height);
        if (blockTime) await db.update(tests).set({ blockTime }).where(eq(tests.id, test.id));
        console.log(`seen      ${test.id}  → ${receipt.pool.toUpperCase()}  height ${receipt.height}  txid ${receipt.txid}`);
      } else {
        await db.update(tests).set({ scannedToHeight: tip, error: null }).where(eq(tests.id, test.id));
      }
    } catch (err) {
      // Leave the test watching; record the error for the UI and retry next cycle.
      const message = err instanceof Error ? err.message : String(err);
      await db.update(tests).set({ error: message }).where(eq(tests.id, test.id));
      console.error(`error     ${test.id}  ${message}`);
    }
  }
}

/**
 * Block time for seen or recently verified payments that don't have it yet (a
 * GetBlock call failed or timed out earlier). A few per cycle; timing only.
 */
async function backfillBlockTimes(db: Db, cfg: WorkerConfig, endpoint: HealthyEndpoint) {
  const missing = await db
    .select({ id: tests.id, height: tests.receivedHeight })
    .from(tests)
    .where(
      and(
        eq(tests.network, cfg.network),
        inArray(tests.status, ["confirming", "received"]),
        isNull(tests.blockTime),
        isNotNull(tests.receivedHeight),
        gt(tests.updatedAt, new Date(Date.now() - 2 * 24 * 3600_000)),
      ),
    )
    .limit(3);
  for (const { id, height } of missing) {
    const blockTime = await blockTimeOrNull(endpoint, height!);
    if (blockTime) await db.update(tests).set({ blockTime }).where(eq(tests.id, id));
  }
}

/** Seen payments become verified once deep enough and, where required, explorer-confirmed. */
async function confirmSeen(db: Db, cfg: WorkerConfig, endpoint: HealthyEndpoint) {
  const seen = await db
    .select()
    .from(tests)
    .where(and(eq(tests.network, cfg.network), eq(tests.status, "confirming")));
  for (const test of seen) {
    const confirmations = endpoint.tip - test.receivedHeight! + 1;
    if (confirmations < cfg.requiredConfirmations) continue;
    let explorerName: string | null = null;
    if (cfg.explorerCheck) {
      const verdict = await confirmOnExplorer(
        cfg.network,
        { txid: test.receivedTxid!, height: test.receivedHeight!, blockHash: test.receivedBlockHash },
        cfg.requiredConfirmations,
      );
      if (verdict.kind !== "confirmed") {
        const prefix = verdict.kind === "disagrees" ? "Explorer disagrees" : "Waiting for explorer";
        await db.update(tests).set({ error: `${prefix} (${verdict.explorer}): ${verdict.reason}` }).where(eq(tests.id, test.id));
        console[verdict.kind === "disagrees" ? "error" : "log"](`${verdict.kind.padEnd(9)} ${test.id}  ${verdict.explorer}: ${verdict.reason}`);
        continue;
      }
      explorerName = verdict.explorer;
    }
    await db
      .update(tests)
      .set({
        status: "received",
        receivedAt: new Date(),
        explorerName,
        explorerConfirmedAt: explorerName ? new Date() : null,
        error: null,
      })
      .where(eq(tests.id, test.id));
    console.log(`verified  ${test.id}  ${confirmations} confirmations${explorerName ? `, confirmed on ${explorerName}` : ""}`);
  }
}

async function main() {
  const configs = loadConfigs();
  const db = createDb();
  // Each network runs its own loop. If one stops with an error, the process exits
  // so the host restarts it, the same as a single-network worker.
  await Promise.all(configs.map((cfg) => runNetwork(db, cfg)));
  await db.$client.end();
}

async function runNetwork(db: Db, cfg: WorkerConfig) {
  const mnemonic = cfg.keySource === "derived" ? requireTestMnemonic() : undefined;
  const endpoints = openEndpoints(cfg.grpcUrls);
  console.log(
    `worker    network=${cfg.network} keys=${cfg.keySource} confirmations=${cfg.requiredConfirmations} explorer=${cfg.explorerCheck ? "on" : "off"}`,
  );
  console.log(`          endpoints: ${endpoints.map((e) => e.url).join(", ")}`);

  if (cfg.keySource === "pool") {
    const [{ n }] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(keyPool)
      .where(and(eq(keyPool.network, cfg.network), eq(keyPool.status, "available")));
    console.log(`          ${n} unused ${cfg.network} pool key(s)`);
  }

  let lastUrl: string | undefined;
  for (;;) {
    let endpoint: HealthyEndpoint | undefined;
    try {
      endpoint = await pickEndpoint(endpoints, cfg.profile.chainName);
    } catch (err) {
      if (err instanceof WrongChainError) throw err; // never fall through to another chain
      console.error(`error     [${cfg.network}] ${err instanceof Error ? err.message : err}`);
    }
    try {
      // Expire stale pending tests before assigning, so they never get an address.
      await expireUnassigned(db, cfg);
      if (endpoint) {
        if (endpoint.url !== lastUrl) console.log(`using     [${cfg.network}] ${endpoint.url} (tip ${endpoint.tip})`);
        lastUrl = endpoint.url;
        await heartbeat(db, cfg, endpoint);
        await assignPending(db, cfg, endpoint, mnemonic);
        await scanAwaiting(db, cfg, endpoint);
        await confirmSeen(db, cfg, endpoint);
        await backfillBlockTimes(db, cfg, endpoint);
      }
      // After the scan, so a payment that landed before the deadline still counts.
      // Needs no chain access, so it also runs when every endpoint is down.
      await expireUnpaid(db, cfg);
      // Last: the NU7 page's block strip, on its own time budget, after the test work is done.
      if (endpoint) await recordBlocks(db, cfg, endpoint);
    } catch (err) {
      // A database outage (or any other failed cycle) is logged and retried next
      // cycle instead of crashing the process into a restart loop. Each step only
      // writes what it finished, so the next cycle picks up where this one stopped.
      if (once) throw err;
      console.error(`error     [${cfg.network}] cycle failed, retrying in ${POLL_INTERVAL_MS / 1000}s: ${describe(err)}`);
    }
    // Deposit checks need only the explorer, not lightwalletd, and run even when the cycle above failed.
    // depositStep catches its own errors and stops after its time budget.
    await depositStep(db, cfg);
    // Exchanges' public ZEC deposit/withdrawal status: mainnet only, every 5 minutes,
    // short timeouts, catches its own errors. Last, so it never delays the scanner.
    await statusStep(db, cfg);
    if (once) break;
    await sleep(POLL_INTERVAL_MS);
  }
  closeEndpoints(endpoints);
}

/** The message plus its causes: Drizzle wraps driver errors as "Failed query: ...", and the reason is in `cause`. */
function describe(err: unknown): string {
  const parts: string[] = [];
  let e: unknown = err;
  for (let depth = 0; e && depth < 4; depth++) {
    if (e instanceof Error) {
      const code = (e as { code?: string }).code;
      parts.push(code ? `${e.message} [${code}]` : e.message);
      e = e.cause;
    } else {
      parts.push(String(e));
      break;
    }
  }
  return parts.join(" <- caused by: ");
}

main().catch((err) => {
  console.error(err instanceof ConfigError ? `Config: ${err.message}` : describe(err));
  process.exit(1);
});
