// One network's NU8 state from its scanner's heartbeat, for the /nu8 page, its metadata and its share cards.
import "server-only";
import { nu8State, type Nu8State } from "./nu8";
import { getScannerHeartbeat } from "./queries";

/** Never throws: a database problem reads as "unknown", and the page and card fall back to the ZIP 280 height. */
export async function readNu8(network: "mainnet" | "testnet", knownHeight: number | null): Promise<Nu8State> {
  try {
    const hb = await getScannerHeartbeat(network);
    return nu8State(hb ? { tip: hb.tip, seenAt: hb.seenAt, upgradeName: hb.upgradeName, upgradeHeight: hb.upgradeHeight } : null, knownHeight);
  } catch {
    return { phase: "unknown" };
  }
}
