import { NU8_MAINNET_HEIGHT, nu8State, type Nu8State } from "@/lib/nu8";
import { nu8Card } from "@/lib/nu8-card";
import { getScannerHeartbeat } from "@/lib/queries";

export const alt = "Ready for NU8? What Zcash's next network upgrade changes: post-quantum transparent addresses, Sapling closing to new deposits, Ironwood staying";
export const size = { width: 1200, height: 630 };
// The card follows the countdown, so redraw it at most every 5 minutes.
export const revalidate = 300;
export const contentType = "image/png";

export default async function Image() {
  let state: Nu8State = { phase: "unknown" };
  try {
    const hb = await getScannerHeartbeat("mainnet");
    state = nu8State(hb ? { tip: hb.tip, seenAt: hb.seenAt, upgradeName: hb.upgradeName, upgradeHeight: hb.upgradeHeight } : null, NU8_MAINNET_HEIGHT);
  } catch {
    // a database problem draws the card with the ZIP 280 height and no countdown
  }
  const etaMs = state.phase === "upcoming" ? state.etaMs : null;
  return nu8Card(state, etaMs !== null ? etaMs - Date.now() : null, etaMs);
}
