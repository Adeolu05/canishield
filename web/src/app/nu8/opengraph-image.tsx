import { ogImage, OG_SIZE } from "@/lib/og";
import { NU8_MAINNET_HEIGHT, nu8State } from "@/lib/nu8";
import { getScannerHeartbeat } from "@/lib/queries";

export const alt = "Ready for NU8? What Zcash's next network upgrade changes and what to check";
export const size = OG_SIZE;
// The card follows the countdown, so redraw it at most every 5 minutes.
export const revalidate = 300;
export const contentType = "image/png";

const fmt = (n: number) => n.toLocaleString("en-US");

export default async function Image() {
  let line = "Mainnet height not set yet";
  try {
    const hb = await getScannerHeartbeat("mainnet");
    const s = nu8State(hb ? { tip: hb.tip, seenAt: hb.seenAt, upgradeName: hb.upgradeName, upgradeHeight: hb.upgradeHeight } : null, NU8_MAINNET_HEIGHT);
    if (s.phase === "upcoming") line = `${fmt(s.blocksLeft)} blocks to go · block ${fmt(s.height)}`;
    if (s.phase === "live") line = `Live since block ${fmt(s.height)}`;
  } catch {
    // a database problem keeps the "not set" line
  }
  return ogImage({
    network: "mainnet",
    eyebrow: "Zcash network upgrade · NU8",
    title: line.startsWith("Live") ? "NU8 is live" : "Ready for NU8?",
    lines: [
      { text: line, tone: "warn" },
      { text: "Post-quantum transparent addresses" },
      { text: "Sapling closes to new deposits" },
    ],
  });
}
