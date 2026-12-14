// NU8 share card (PNG, 1200x630), in the same style as the NU7 card.
// Satori: flexbox and absolute positioning only, every multi-child div needs display:flex.
import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { MARK_CHECK, MARK_SHIELD } from "./brand";
import { BONSAI_DOTS } from "./bonsai-dots";
import { NU8_MAINNET_HEIGHT, NU8_TESTNET_HEIGHT, formatRemaining, type Nu8State } from "./nu8";

const W = 1200;
const H = 630;
const BG = "#0b0a08";
const GOLD = "#f4b728";
const INK = "#f3eee3";
const DIM = "#8f877a";
const GREEN = "#3ddc97";
const RED = "#ff6b7a";

let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 700 | 400; style: "normal" | "italic" }[]> | undefined;
function loadFonts() {
  const dir = join(process.cwd(), "assets", "fonts");
  fonts ??= Promise.all([
    readFile(join(dir, "InterTight-Bold.ttf")).then((data) => ({ name: "Inter Tight", data, weight: 700 as const, style: "normal" as const })),
    readFile(join(dir, "InterTight-Medium.ttf")).then((data) => ({ name: "Inter Tight", data, weight: 500 as const, style: "normal" as const })),
    readFile(join(dir, "InstrumentSerif-Italic.ttf")).then((data) => ({ name: "Serif", data, weight: 400 as const, style: "italic" as const })),
    readFile(join(dir, "JetBrainsMono-Medium.ttf")).then((data) => ({ name: "Mono", data, weight: 500 as const, style: "normal" as const })),
  ]).catch((err) => {
    fonts = undefined;
    throw err;
  });
  return fonts;
}

const fmt = (n: number) => n.toLocaleString("en-US");
const UTC_ETA = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });

/** What NU8 changes, as three tiles: new, closing, staying. Each line is in ZIP 280, ZIP 219 or Zodl's NU8 post. */
const CHANGES = [
  { tag: "NEW", title: "Post-quantum transparent", note: "Bonsai signatures", color: GOLD },
  { tag: "CLOSING", title: "Sapling", note: "no new deposits", color: RED },
  { tag: "STAYS", title: "Ironwood", note: "keeps working", color: GREEN },
];

export async function nu8Card(state: Nu8State, remainingMs: number | null, etaMs: number | null) {
  const live = state.phase === "live";
  const upcoming = state.phase === "upcoming";
  const big = upcoming ? fmt(state.blocksLeft) : fmt(live ? state.height : NU8_MAINNET_HEIGHT);
  const bigLabel = upcoming ? (state.blocksLeft === 1 ? "block to go" : "blocks to go") : live ? "activation block" : "Mainnet activation block";
  const detail = upcoming
    ? remainingMs !== null && remainingMs > 0 && etaMs
      ? `About ${formatRemaining(remainingMs)} · est. ${UTC_ETA.format(etaMs)} UTC`
      : "Any moment now"
    : live
      ? "Sapling is closed to new deposits"
      : `Testnet first, at its block ${fmt(NU8_TESTNET_HEIGHT)}`;
  const [t1, t2] = live ? ["NU8 is", "live."] : ["Ready for", "NU8?"];
  const footer = upcoming ? `Activates at Mainnet block ${fmt(state.height)}` : "Every claim on the page links to its source";
  const glow = "radial-gradient(ellipse 760px 320px at 74% 40%, rgba(244,183,40,0.18), rgba(11,10,8,0))";

  // The dot-matrix bonsai from the /nu8 hero, behind the right half of the card.
  const treeH = 600;
  const treeW = Math.round((BONSAI_DOTS.width / BONSAI_DOTS.height) * treeH);
  const tree = (
    <svg
      width={treeW}
      height={treeH}
      viewBox={`0 0 ${BONSAI_DOTS.width} ${BONSAI_DOTS.height}`}
      style={{ position: "absolute", right: 30, top: 20, opacity: 0.55 }}
    >
      {BONSAI_DOTS.paths.map((p, i) => (
        <path key={i} d={p.d} fill={p.fill} fillOpacity={p.opacity} />
      ))}
    </svg>
  );

  const element = (
    <div style={{ width: W, height: H, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "52px 56px 44px", background: BG, backgroundImage: glow, color: INK, fontFamily: "Inter Tight", position: "relative" }}>
      {tree}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 26, fontWeight: 700 }}>
          <svg width={36} height={36} viewBox="0 0 32 32">
            <path d={MARK_SHIELD} fill={GOLD} />
            <path d={MARK_CHECK} fill="none" stroke="#18181B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Can I Shield?</span>
        </div>
        <div style={{ display: "flex", fontFamily: "Mono", fontSize: 19, color: DIM }}>canishield.vercel.app/nu8</div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", fontFamily: "Mono", fontSize: 17, letterSpacing: 4, color: GOLD }}>ZCASH NETWORK UPGRADE · NU8</div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 82, fontWeight: 700, letterSpacing: -3, lineHeight: 0.95 }}>
            <span>{t1}</span>
            <span style={{ fontFamily: "Serif", fontStyle: "italic", fontWeight: 400, color: GOLD, fontSize: 100, letterSpacing: 0 }}>{t2}</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
          <div style={{ display: "flex", fontSize: upcoming || live ? 112 : 104, fontWeight: 700, color: GOLD, lineHeight: 1, letterSpacing: -3 }}>{big}</div>
          <div style={{ display: "flex", fontSize: 28, fontWeight: 500 }}>{bigLabel}</div>
          <div style={{ display: "flex", fontSize: 20, color: DIM }}>{detail}</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 18 }}>
        {CHANGES.map((c) => (
          <div
            key={c.tag}
            style={{ display: "flex", flex: 1, flexDirection: "column", gap: 6, padding: "18px 22px", borderRadius: 18, border: `2px solid ${c.color}`, background: "rgba(16,14,11,0.88)" }}
          >
            <div style={{ display: "flex", fontFamily: "Mono", fontSize: 15, letterSpacing: 3, color: c.color }}>{c.tag}</div>
            <div style={{ display: "flex", fontSize: 26, fontWeight: 700 }}>{c.title}</div>
            <div style={{ display: "flex", fontSize: 19, color: DIM }}>{c.note}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", fontFamily: "Mono", fontSize: 16, color: DIM }}>{footer}</div>
    </div>
  );

  return new ImageResponse(element, { width: W, height: H, fonts: await loadFonts() });
}
