// NU8, the next network upgrade, and the facts the /nu8 page states. Every claim on
// that page links to one of SOURCES; keep the two in step. Read 10 December 2026,
// when ZIP 280 was still a Draft and the Mainnet height was not yet set.

/** Consensus branch ID (ZIP 280). */
export const NU8_BRANCH_ID = "0x42E13092";
/** Testnet activation height (ZIP 280). Mainnet: to be determined. */
export const NU8_TESTNET_HEIGHT = 4_726_000;
/**
 * Mainnet activation height, filled in here once ZIP 280 sets it, so the page stays
 * right after activation when endpoints stop reporting NU8 as pending. Until then
 * the height comes only from the scanner's endpoint.
 */
export const NU8_MAINNET_HEIGHT: number | null = null;
/** Minimum peer protocol version for Mainnet NU8 nodes (ZIP 280). */
export const NU8_MAINNET_MIN_PROTOCOL = 170_210;
/** Block spacing since NU7 (ZIP 218). */
export const SPACING_S = 25;

export const SOURCES = {
  zip280: { label: "ZIP 280: Deployment of NU8 (Draft)", href: "https://zips.z.cash/zip-0280" },
  zip219: { label: "ZIP 219: Disabling new value in the Sapling pool (Draft)", href: "https://zips.z.cash/zip-0219" },
  zodl: { label: "Preparing Zodl for NU8 (forum, Zodl)", href: "https://forum.zcashcommunity.com/t/preparing-zodl-for-nu8/60055" },
  pq: { label: "Post-Quantum Zcash documentation", href: "https://zcash.github.io/pqzcash/" },
} as const;

/**
 * Cryppit's NU8 readiness board, linked from /nu8 until activation. Checked 11 Dec 2026:
 * it uses branch ID 0x42E13092 and gives no Mainnet date or height ("Not set").
 * Recheck both before keeping the link if the board changes.
 */
export const READINESS_BOARD = { label: "Cryppit's NU8 readiness board", href: "https://cryppit.github.io/nu8-readiness/" } as const;

/** What the worker last stored for Mainnet: its tip and the pending upgrade its endpoint reported. */
export interface Nu8Heartbeat {
  tip: number | null;
  seenAt: Date | null;
  upgradeName: string | null;
  upgradeHeight: number | null;
}

export type Nu8State =
  | { phase: "unknown" }
  /** The network has not announced a Mainnet height yet. */
  | { phase: "unscheduled"; tip: number }
  | { phase: "upcoming"; tip: number; height: number; blocksLeft: number; /** Estimated activation, ms since epoch. */ etaMs: number }
  | { phase: "live"; tip: number; height: number; blocksSince: number };

const isNu8 = (name: string | null) => !!name && /^nu\s*8$/i.test(name.trim());

/**
 * Where Mainnet is relative to NU8. The height comes only from the scanner's endpoint
 * (GetLightdInfo's pending upgrade), never from this file, so the page can't show a
 * height nobody has set. `knownHeight` keeps the page right after activation, when
 * endpoints stop reporting NU8 as pending.
 */
export function nu8State(hb: Nu8Heartbeat | null, knownHeight: number | null = null): Nu8State {
  const tip = hb?.tip;
  if (tip == null || !Number.isFinite(tip) || tip <= 0) return { phase: "unknown" };
  const reported = isNu8(hb!.upgradeName) && hb!.upgradeHeight && hb!.upgradeHeight > 0 ? hb!.upgradeHeight : null;
  const height = reported ?? knownHeight;
  if (!height) return { phase: "unscheduled", tip };
  if (tip >= height) return { phase: "live", tip, height, blocksSince: tip - height };
  const blocksLeft = height - tip;
  const from = hb!.seenAt?.getTime() ?? Date.now();
  return { phase: "upcoming", tip, height, blocksLeft, etaMs: from + blocksLeft * SPACING_S * 1000 };
}

/** "3 d 4 h", "2 h 5 min", "12 min", "under a minute". */
export function formatRemaining(ms: number): string {
  const min = Math.floor(Math.max(0, ms) / 60_000);
  if (min < 1) return "under a minute";
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) {
    const m = min - h * 60;
    return m ? `${h} h ${m} min` : `${h} h`;
  }
  const d = Math.floor(h / 24);
  const rh = h - d * 24;
  return rh ? `${d} d ${rh} h` : `${d} d`;
}
