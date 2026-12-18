// CanIShield scanner worker. One process serves one or more networks (testnet by
// default), each in its own loop over a shared database connection.
//
// Each cycle:
//   expire never-assigned tests → assign addresses to pending tests →
//   scan awaiting tests → confirm seen payments (depth + explorer) →
//   rescan due tests once more from their birthday, then expire unpaid ones
//
// On start, open tests are rescanned from their birthday: if a library could
// not read a payment (NU8's new branch id on Dec 17, 2026), the fixed worker
// finds it again by itself instead of needing a manual database rewind.
import { setTimeout as sleep } from "node:timers/promises";
import { and, asc, eq, gt, inArray, isNotNull, isNull, lt, sql } from "drizzle-orm";
import { createDb, keyPool, services, tests, workerHeartbeats, type Db, type Test } from "@zecproof/db";
import { ConfigError, ENDPOINT_TIMEOUT_MS, POLL_INTERVAL_MS, loadConfigs, requireTestMnemonic, type WorkerConfig } from "./config";
import { WrongChainError, closeEndpoints, openEndpoints, pickEndpoint, type HealthyEndpoint } from "./endpoints";
import { confirmOnExplorer } from "./explorer";
import { addressesForType, deriveTestKeys, type TestKeys } from "./keys";
import { takePoolKey } from "./pool";
import { getBlockTime } from "./lightwalletd";
import { findFirstReceipt } from "./scanner";
import { recordBlocks } from "./blocks";
import { statusStep } from "./status-step";
import { LOW_KEYS, OpsAlerts } from "./ops-alerts";
import { repeatsTheBoard } from "./review-store";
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
          // Every test still waiting gets the honest message, not just the oldest one.
          const waiting = pending.slice(pending.indexOf(test)).map((t) => t.id);
          await tx.update(tests).set({ error: `All ${network} test addresses are in use right now.` }).where(inArray(tests.id, waiting));
          console.error(`pool      empty: ${waiting.length} test(s) stay pending`);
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

/** Past the deadline this long, a test expires even if it couldn't get its final rescan. */
const EXPIRE_ANYWAY_MS = 24 * 3600_000;

/**
 * Awaiting tests past their deadline. Runs after the cycle's last scan. Each
 * one is rescanned from its birthday first, so a payment a scan missed is
 * still found; one that can't be rescanned (no endpoint, an error) waits for
 * the next cycle, up to a day.
 */
async function expireUnpaid(db: Db, cfg: WorkerConfig, endpoint: HealthyEndpoint | undefined) {
  const due = await db
    .select()
    .from(tests)
    .where(and(eq(tests.network, cfg.network), eq(tests.status, "awaiting_payment"), lt(tests.expiresAt, new Date())));
  for (const test of due) {
    const overdue = Date.now() - (test.expiresAt?.getTime() ?? 0) > EXPIRE_ANYWAY_MS;
    const final = endpoint ? await scanTest(db, cfg, endpoint, test, true) : null;
    if (final?.kind === "seen") continue;
    if (final?.kind !== "none" && !overdue) continue;
    const [expired] = await db
      .update(tests)
      .set({ status: "expired" })
      .where(and(eq(tests.id, test.id), eq(tests.status, "awaiting_payment")))
      .returning({ id: tests.id });
    if (expired) console.log(`expired   ${test.id}  (no payment${final?.kind === "none" ? ", rescanned from birthday" : ", not rescanned"})`);
  }
}

/** How long an expired test's address is still watched: exchanges sometimes hold a withdrawal for days. */
const LATE_WATCH_MS = 7 * 24 * 3600_000;
/** Late watching is slow on purpose: every this many cycles (about 5 minutes), a few tests at a time. */
const LATE_EVERY_CYCLES = 10;
const LATE_PER_CYCLE = 25;

/**
 * Expired tests are still watched for a week. Their keys are used up anyway, so
 * a withdrawal the service held past the deadline still counts (marked late).
 * The tests watched least recently go first.
 */
async function scanLate(db: Db, cfg: WorkerConfig, endpoint: HealthyEndpoint) {
  const watched = await db
    .select()
    .from(tests)
    .where(
      and(
        eq(tests.network, cfg.network),
        eq(tests.status, "expired"),
        isNotNull(tests.ufvk),
        isNotNull(tests.birthdayHeight),
        gt(tests.expiresAt, new Date(Date.now() - LATE_WATCH_MS)),
      ),
    )
    .orderBy(asc(tests.updatedAt))
    .limit(LATE_PER_CYCLE);
  const errors: string[] = [];
  for (const test of watched) {
    const r = await scanTest(db, cfg, endpoint, test);
    if (r.kind === "error") errors.push(r.message);
  }
  return errors;
}

/** The visitor hash only limits how many tests one visitor starts; it is kept a day at most. */
async function clearCreatorHashes(db: Db, cfg: WorkerConfig) {
  await db
    .update(tests)
    .set({ creatorHash: null })
    .where(and(eq(tests.network, cfg.network), isNotNull(tests.creatorHash), lt(tests.createdAt, new Date(Date.now() - 24 * 3600_000))));
}

async function unusedKeys(db: Db, cfg: WorkerConfig): Promise<number> {
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(keyPool)
    .where(and(eq(keyPool.network, cfg.network), eq(keyPool.status, "available")));
  return n;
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

type ScanResult = { kind: "seen" } | { kind: "none" } | { kind: "error"; message: string };

/**
 * Looks for the test's first payment and records it. `fromBirthday` rescans
 * every block since the address was made instead of only the new ones.
 */
async function scanTest(db: Db, cfg: WorkerConfig, endpoint: HealthyEndpoint, test: Test, fromBirthday = false): Promise<ScanResult> {
  const late = test.status === "expired";
  const { tip } = endpoint;
  try {
    const receipt = await findFirstReceipt(endpoint, cfg.network, fromBirthday ? { ...test, scannedToHeight: null } : test);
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
          latePayment: late,
        })
        .where(and(eq(tests.id, test.id), eq(tests.status, late ? "expired" : "awaiting_payment")));
      // After the receipt is safely written: timing only, never in its way.
      const blockTime = await blockTimeOrNull(endpoint, receipt.height);
      if (blockTime) await db.update(tests).set({ blockTime }).where(eq(tests.id, test.id));
      console.log(`seen      ${test.id}  → ${receipt.pool.toUpperCase()}  height ${receipt.height}  txid ${receipt.txid}${late ? "  (after the deadline)" : ""}`);
      return { kind: "seen" };
    }
    await db.update(tests).set({ scannedToHeight: tip, error: null }).where(eq(tests.id, test.id));
    return { kind: "none" };
  } catch (err) {
    // Leave the test watching; record the error for the UI and retry next cycle.
    const message = err instanceof Error ? err.message : String(err);
    await db.update(tests).set({ error: message }).where(eq(tests.id, test.id));
    console.error(`error     ${test.id}  ${message}`);
    return { kind: "error", message };
  }
}

/** Scans every awaiting test. Returns the cycle's scan errors, for the alerts. */
async function scanAwaiting(db: Db, cfg: WorkerConfig, endpoint: HealthyEndpoint): Promise<string[]> {
  const awaiting = await db
    .select()
    .from(tests)
    .where(and(eq(tests.network, cfg.network), eq(tests.status, "awaiting_payment")));
  const errors: string[] = [];
  for (const test of awaiting) {
    const r = await scanTest(db, cfg, endpoint, test);
    if (r.kind === "error") errors.push(r.message);
  }
  return errors;
}

/**
 * Sends open tests back to their birthday so the next scan reads every block
 * again. Run once per start: a payment a broken library skipped is found by
 * the fixed one without anyone touching the database.
 */
async function rewindAwaiting(db: Db, cfg: WorkerConfig) {
  const rewound = await db
    .update(tests)
    .set({ scannedToHeight: sql`${tests.birthdayHeight} - 1` })
    .where(and(eq(tests.network, cfg.network), eq(tests.status, "awaiting_payment"), isNotNull(tests.birthdayHeight)))
    .returning({ id: tests.id });
  console.log(`rescan    [${cfg.network}] ${rewound.length} open test(s) from their birthday`);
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
async function confirmSeen(db: Db, cfg: WorkerConfig, endpoint: HealthyEndpoint, ops: OpsAlerts) {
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
        if (verdict.kind === "disagrees") {
          await ops.problem(`disagree:${test.id}`, true, "an explorer disagrees with a seen payment. Check it before it counts.", `Test ${test.id}, ${verdict.explorer}: ${verdict.reason}`);
        }
        continue;
      }
      explorerName = verdict.explorer;
    }
    const held = cfg.network === "mainnet" && !(await repeatsTheBoard(db, cfg.network, test));
    await db
      .update(tests)
      .set({
        status: "received",
        receivedAt: new Date(),
        explorerName,
        explorerConfirmedAt: explorerName ? new Date() : null,
        error: null,
        review: held ? "held" : null,
      })
      .where(eq(tests.id, test.id));
    console.log(`verified  ${test.id}  ${confirmations} confirmations${explorerName ? `, confirmed on ${explorerName}` : ""}${held ? "  (held for review)" : ""}`);
    if (held) {
      const [svc] = await db.select({ name: services.name }).from(services).where(eq(services.id, test.serviceId));
      await ops.problem(
        `review:${test.id}`,
        true,
        `a new result waits for your review: ${svc?.name ?? "a service"}, ${test.addressType} → ${test.receivedPool}.`,
        `Test ${test.id}. List: npm run tests:review -w worker. Publish: npm run tests:review -w worker -- approve ${test.id}`,
      );
    }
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

  if (cfg.keySource === "pool") console.log(`          ${await unusedKeys(db, cfg)} unused ${cfg.network} pool key(s)`);

  const ops = new OpsAlerts(cfg.network);
  let rewound = false;
  let cycle = 0;
  let lastUrl: string | undefined;
  for (;;) {
    let endpoint: HealthyEndpoint | undefined;
    let endpointError: string | undefined;
    try {
      endpoint = await pickEndpoint(endpoints, cfg.profile.chainName);
    } catch (err) {
      if (err instanceof WrongChainError) throw err; // never fall through to another chain
      endpointError = err instanceof Error ? err.message : String(err);
      console.error(`error     [${cfg.network}] ${endpointError}`);
    }
    await ops.lastingProblem("endpoints", !endpoint, "no lightwalletd endpoint is reachable, so nothing is scanned", endpointError);
    try {
      if (!rewound) {
        await rewindAwaiting(db, cfg);
        rewound = true;
      }
      if (cfg.keySource === "pool") {
        const n = await unusedKeys(db, cfg);
        await ops.problem("keys-low", n <= LOW_KEYS, `${n} unused test keys left. Import a new batch before testers see "no address free".`);
      }
      await clearCreatorHashes(db, cfg);
      // Expire stale pending tests before assigning, so they never get an address.
      await expireUnassigned(db, cfg);
      if (endpoint) {
        if (endpoint.url !== lastUrl) console.log(`using     [${cfg.network}] ${endpoint.url} (tip ${endpoint.tip})`);
        lastUrl = endpoint.url;
        await heartbeat(db, cfg, endpoint);
        await assignPending(db, cfg, endpoint, mnemonic);
        const scanErrors = await scanAwaiting(db, cfg, endpoint);
        if (cycle % LATE_EVERY_CYCLES === 0) scanErrors.push(...(await scanLate(db, cfg, endpoint)));
        await ops.lastingProblem("scan", scanErrors.length > 0, "open tests can't be scanned, so payments aren't being recorded", scanErrors[0]);
        await confirmSeen(db, cfg, endpoint, ops);
        await backfillBlockTimes(db, cfg, endpoint);
      }
      // After the scan, so a payment that landed before the deadline still counts.
      // Needs no chain access, so it also runs when every endpoint is down.
      await expireUnpaid(db, cfg, endpoint);
      // Last: the NU7 page's block strip, on its own time budget, after the test work is done.
      if (endpoint) await recordBlocks(db, cfg, endpoint);
      await ops.lastingProblem("cycle", false, "scanner cycles are failing");
    } catch (err) {
      // A database outage (or any other failed cycle) is logged and retried next
      // cycle instead of crashing the process into a restart loop. Each step only
      // writes what it finished, so the next cycle picks up where this one stopped.
      if (once) throw err;
      console.error(`error     [${cfg.network}] cycle failed, retrying in ${POLL_INTERVAL_MS / 1000}s: ${describe(err)}`);
      await ops.lastingProblem("cycle", true, "scanner cycles are failing", describe(err));
    }
    // Deposit checks need only the explorer, not lightwalletd, and run even when the cycle above failed.
    // depositStep catches its own errors and stops after its time budget.
    await depositStep(db, cfg);
    // Exchanges' public ZEC deposit/withdrawal status: mainnet only, every 5 minutes,
    // short timeouts, catches its own errors. Last, so it never delays the scanner.
    await statusStep(db, cfg);
    if (once) break;
    cycle++;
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
