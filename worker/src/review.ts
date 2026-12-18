// Which newly verified results go on the board by themselves, and which wait
// for the maintainer. Pure, for tests.
//
// A test proves a payment reached the test address. It can't prove who sent it:
// anyone can start a "Kraken" test and pay it from their own wallet. So on
// mainnet a result is only published by itself when it repeats what the board
// already shows for that service and address type. Anything new waits:
//   - the first result for that service and address type,
//   - a result that flips it between shielded and transparent (a new verdict),
//   - the first result after a network upgrade (a new "tested after NU8" claim).
import type { Pool } from "@zecproof/db";

export interface Landed {
  pool: Pool;
  height: number;
}

const shielded = (pool: Pool) => pool !== "transparent";

export function publishesWithoutReview(next: Landed, latestPublished: Landed | null, upgradeHeight: number | null): boolean {
  if (!latestPublished) return false;
  if (shielded(next.pool) !== shielded(latestPublished.pool)) return false;
  if (upgradeHeight != null && next.height >= upgradeHeight && latestPublished.height < upgradeHeight) return false;
  return true;
}
