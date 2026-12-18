// Which side of a network upgrade a result is on, from the block its payment
// landed in. Pure, so the board, the NU8 page and the tests share one rule.
import type { Pool } from "@zecproof/db";

export type UpgradeSide = "after" | "before";

/** "after" if any on-chain payment landed at or after activation, "before" if all landed earlier, null with no block heights. */
export function upgradeSide(heights: (number | null | undefined)[], activation: number): UpgradeSide | null {
  const known = heights.filter((h): h is number => typeof h === "number");
  if (known.length === 0) return null;
  return known.some((h) => h >= activation) ? "after" : "before";
}

export interface RetestRow {
  serviceId: string;
  name: string;
  slug: string;
  height: number;
  pool: Pool;
  txid: string;
}

/**
 * One row per service: its first verified payment at or after activation,
 * ordered by block, so the list reads in the order the retests landed.
 */
export function retestsAfter(
  verified: { serviceId: string; receivedHeight: number | null; receivedPool: Pool | null; receivedTxid: string | null }[],
  services: Map<string, { name: string; slug: string }>,
  activation: number,
): RetestRow[] {
  const first = new Map<string, RetestRow>();
  for (const t of verified) {
    if (t.receivedHeight == null || t.receivedHeight < activation || !t.receivedPool || !t.receivedTxid) continue;
    const s = services.get(t.serviceId);
    if (!s) continue;
    const cur = first.get(t.serviceId);
    if (!cur || t.receivedHeight < cur.height) {
      first.set(t.serviceId, { serviceId: t.serviceId, name: s.name, slug: s.slug, height: t.receivedHeight, pool: t.receivedPool, txid: t.receivedTxid });
    }
  }
  return [...first.values()].sort((a, b) => a.height - b.height);
}
