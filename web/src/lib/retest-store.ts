import "server-only";
// The database side of the retest cooldown (see retest-cooldown.ts): the latest
// result per service and address type, and the upgrade the scanner knows of.
import { and, desc, eq, inArray, isNull, ne, or } from "drizzle-orm";
import { tests, workerHeartbeats, type AddressType, type Db } from "@zecproof/db";
import { retestOpensAt, type LastResult, type Upgrade } from "./retest-cooldown";
import type { NetworkId } from "./network";

type Reader = Pick<Db, "select">;

export interface Cooldown {
  opensAt: Date;
  /** Only for a published result; a test still confirming or held for review isn't linked from elsewhere. */
  testId: string | null;
  verifiedAt: Date;
  height: number;
}

/**
 * Results that block a retest: verified ones on the board or waiting for
 * review, and payments still confirming. Not rejected ones: those never count.
 */
const countsForCooldown = and(
  inArray(tests.status, ["received", "confirming"]),
  or(isNull(tests.review), ne(tests.review, "rejected")),
);

async function upgradeAndTip(db: Reader, network: NetworkId): Promise<{ upgrade: Upgrade | null; tip: number | null }> {
  const [hb] = await db
    .select({ tip: workerHeartbeats.tip, upgradeHeight: workerHeartbeats.upgradeHeight })
    .from(workerHeartbeats)
    .where(eq(workerHeartbeats.network, network));
  return { upgrade: hb?.upgradeHeight != null ? { height: hb.upgradeHeight } : null, tip: hb?.tip ?? null };
}

const publishedId = (row: { id: string; status: string; review: string | null }) =>
  row.status === "received" && (row.review === null || row.review === "approved") ? row.id : null;

function toLast(row: { receivedHeight: number | null; receivedAt: Date | null; updatedAt: Date }): LastResult | null {
  return row.receivedHeight == null ? null : { at: row.receivedAt ?? row.updatedAt, height: row.receivedHeight };
}

/** The cooldown for one service and address type, or null when it can be tested now. Mainnet only. */
export async function cooldownFor(db: Reader, network: NetworkId, serviceId: string, type: AddressType, now = new Date()): Promise<Cooldown | null> {
  if (network !== "mainnet") return null;
  const [last] = await db
    .select({ id: tests.id, status: tests.status, review: tests.review, receivedHeight: tests.receivedHeight, receivedAt: tests.receivedAt, updatedAt: tests.updatedAt })
    .from(tests)
    .where(and(eq(tests.network, network), eq(tests.serviceId, serviceId), eq(tests.addressType, type), countsForCooldown))
    .orderBy(desc(tests.receivedHeight))
    .limit(1);
  const result = last ? toLast(last) : null;
  if (!last || !result) return null;
  const { upgrade, tip } = await upgradeAndTip(db, network);
  const opensAt = retestOpensAt(result, upgrade, tip, now);
  return opensAt ? { opensAt, testId: publishedId(last), verifiedAt: result.at, height: result.height } : null;
}

/** Every cooldown on a network, by service id and address type, for the test form. Mainnet only. */
export async function allCooldowns(db: Reader, network: NetworkId, now = new Date()): Promise<Record<string, Partial<Record<AddressType, Cooldown>>>> {
  if (network !== "mainnet") return {};
  const rows = await db
    .select({
      id: tests.id,
      status: tests.status,
      review: tests.review,
      serviceId: tests.serviceId,
      addressType: tests.addressType,
      receivedHeight: tests.receivedHeight,
      receivedAt: tests.receivedAt,
      updatedAt: tests.updatedAt,
    })
    .from(tests)
    .where(and(eq(tests.network, network), countsForCooldown))
    .orderBy(desc(tests.receivedHeight));
  const { upgrade, tip } = await upgradeAndTip(db, network);
  const out: Record<string, Partial<Record<AddressType, Cooldown>>> = {};
  for (const row of rows) {
    const bySvc = (out[row.serviceId] ??= {});
    if (row.addressType in bySvc) continue; // the newest one per service and type only
    const result = toLast(row);
    if (!result) continue;
    const opensAt = retestOpensAt(result, upgrade, tip, now);
    // Keep a marker even when open, so an older result isn't picked up for this pair.
    bySvc[row.addressType] = opensAt ? { opensAt, testId: publishedId(row), verifiedAt: result.at, height: result.height } : undefined;
  }
  for (const id of Object.keys(out)) {
    for (const t of Object.keys(out[id]) as AddressType[]) if (!out[id][t]) delete out[id][t];
    if (Object.keys(out[id]).length === 0) delete out[id];
  }
  return out;
}
