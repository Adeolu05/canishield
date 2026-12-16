// Live NU8 share cards (PNG) in three shapes, in the same style as the NU7 cards.
// The wide card is also the page's link preview.
// Satori: flexbox and absolute positioning only, every multi-child div needs display:flex.
import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { MARK_CHECK, MARK_SHIELD } from "./brand";
import { BONSAI_DOTS } from "./bonsai-dots";
import { CARD_FORMATS, type CardFormat } from "./card-formats";
import { NU8_MAINNET_HEIGHT, formatRemaining, type Nu8State } from "./nu8";

const BG = "#0b0a08";
const GOLD = "#f4b728";
const INK = "#f3eee3";
const DIM = "#8f877a";
const GREEN = "#3ddc97";
const RED = "#ff6b7a";

let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 700 | 400; style: "normal" | "italic" }[]> | undefined;
function loadFonts() {
  const dir = join(process.cwd(), "assets", "fonts");
  // A failed read is not cached: the next card tries again instead of failing until a cold start.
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

function Mark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32">
      <path d={MARK_SHIELD} fill={GOLD} />
      <path d={MARK_CHECK} fill="none" stroke="#18181B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The dot-matrix bonsai from the /nu8 hero, drawn behind the text. */
function Tree({ height, right, top, opacity }: { height: number; right: number; top: number; opacity: number }) {
  const width = Math.round((BONSAI_DOTS.width / BONSAI_DOTS.height) * height);
  return (
    <svg width={width} height={height} viewBox={`0 0 ${BONSAI_DOTS.width} ${BONSAI_DOTS.height}`} style={{ position: "absolute", right, top, opacity }}>
      {BONSAI_DOTS.paths.map((p, i) => (
        <path key={i} d={p.d} fill={p.fill} fillOpacity={p.opacity} />
      ))}
    </svg>
  );
}

/** The largest font size up to `max` at which `text` fits in `width` (bold Inter Tight digits run about 0.6 em). */
const fit = (text: string, width: number, max: number) => Math.min(max, Math.floor(width / (text.length * 0.6)));

export async function nu8Card(format: CardFormat, state: Nu8State, now = Date.now()) {
  const { width, height } = CARD_FORMATS[format];
  const wide = format === "wide";
  const story = format === "story";
  const live = state.phase === "live";
  const upcoming = state.phase === "upcoming";
  const remainingMs = upcoming ? state.etaMs - now : null;

  const big = upcoming ? fmt(state.blocksLeft) : fmt(live ? state.height : NU8_MAINNET_HEIGHT);
  const bigLabel = upcoming ? (state.blocksLeft === 1 ? "block to go" : "blocks to go") : live ? "activation block" : "Mainnet activation block";
  const detail = upcoming
    ? remainingMs !== null && remainingMs > 0
      ? `About ${formatRemaining(remainingMs)} · est. ${UTC_ETA.format(state.etaMs)} UTC`
      : "Any moment now"
    : live
      ? "Sapling is closed to new deposits"
      : "Height set by ZIP 280";
  const [t1, t2] = live ? ["NU8 is", "live."] : ["Ready for", "NU8?"];
  const footnote = upcoming ? `Activates at Mainnet block ${fmt(state.height)}` : "Every claim on the page links to its source";
  const glow = `radial-gradient(ellipse ${Math.round(width * 0.63)}px ${Math.round(height * 0.5)}px at 74% ${story ? "42%" : "40%"}, rgba(244,183,40,0.18), rgba(11,10,8,0))`;
  const pad = wide ? "52px 56px 44px" : story ? 90 : 80;
  const inner = width - (wide ? 112 : story ? 180 : 160);

  const brand = (size: number, url: boolean) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: size, fontWeight: 700 }}>
        <Mark size={Math.round(size * 1.38)} />
        <span>Can I Shield?</span>
      </div>
      {url && <div style={{ display: "flex", fontFamily: "Mono", fontSize: 19, color: DIM }}>canishield.vercel.app/nu8</div>}
    </div>
  );
  const eyebrow = (size: number) => (
    <div style={{ display: "flex", fontFamily: "Mono", fontSize: size, letterSpacing: 4, color: GOLD }}>ZCASH NETWORK UPGRADE · NU8</div>
  );
  const serif = (size: number) => ({ fontFamily: "Serif", fontStyle: "italic" as const, fontWeight: 400, color: GOLD, fontSize: size, letterSpacing: 0 });
  const number = (max: number, align: "flex-start" | "flex-end", labelSize: number, detailSize: number) => {
    const size = fit(big, inner, max);
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: align, gap: 6 }}>
        <div style={{ display: "flex", fontSize: size, fontWeight: 700, color: GOLD, lineHeight: 1, letterSpacing: -size * 0.03 }}>{big}</div>
        <div style={{ display: "flex", fontSize: labelSize, fontWeight: 500 }}>{bigLabel}</div>
        <div style={{ display: "flex", fontSize: detailSize, color: DIM }}>{detail}</div>
      </div>
    );
  };
  const tile = (c: (typeof CHANGES)[number], s: number, row: boolean) => (
    <div
      key={c.tag}
      style={{
        display: "flex",
        // In a column (the story card) a tile takes its own height; in a row the tiles share the width.
        ...(row ? {} : { flex: 1 }),
        flexDirection: row ? "row" : "column",
        alignItems: row ? "center" : "stretch",
        gap: row ? 22 : 6,
        padding: `${Math.round(s * 0.7)}px ${Math.round(s * 0.85)}px`,
        borderRadius: 18,
        border: `2px solid ${c.color}`,
        background: "rgba(16,14,11,0.88)",
      }}
    >
      <div style={{ display: "flex", fontFamily: "Mono", fontSize: Math.round(s * 0.58), letterSpacing: 3, color: c.color, ...(row ? { width: s * 5 } : {}) }}>{c.tag}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ display: "flex", fontSize: s, fontWeight: 700 }}>{c.title}</div>
        <div style={{ display: "flex", fontSize: Math.round(s * 0.73), color: DIM }}>{c.note}</div>
      </div>
    </div>
  );
  const footer = (urlSize: number, lineSize: number) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", fontFamily: "Mono", fontSize: urlSize, color: INK }}>canishield.vercel.app/nu8</div>
      <div style={{ display: "flex", fontFamily: "Mono", fontSize: lineSize, color: DIM }}>{footnote}</div>
    </div>
  );
  const frame = {
    width,
    height,
    display: "flex",
    flexDirection: "column" as const,
    justifyContent: "space-between",
    padding: pad,
    background: BG,
    backgroundImage: glow,
    color: INK,
    fontFamily: "Inter Tight",
    position: "relative" as const,
  };

  const element = wide ? (
    <div style={frame}>
      <Tree height={600} right={30} top={20} opacity={0.55} />
      {brand(26, true)}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {eyebrow(17)}
          <div style={{ display: "flex", flexDirection: "column", fontSize: 82, fontWeight: 700, letterSpacing: -3, lineHeight: 0.95 }}>
            <span>{t1}</span>
            <span style={serif(100)}>{t2}</span>
          </div>
        </div>
        {number(upcoming || live ? 112 : 104, "flex-end", 28, 20)}
      </div>
      <div style={{ display: "flex", gap: 18 }}>{CHANGES.map((c) => tile(c, 26, false))}</div>
      <div style={{ display: "flex", fontFamily: "Mono", fontSize: 16, color: DIM }}>{footnote}</div>
    </div>
  ) : story ? (
    <div style={frame}>
      <Tree height={1040} right={-70} top={430} opacity={0.5} />
      {brand(36, false)}
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {eyebrow(26)}
        <div style={{ display: "flex", flexDirection: "column", fontSize: 150, fontWeight: 700, letterSpacing: -5, lineHeight: 0.95 }}>
          <span>{t1}</span>
          <span style={serif(210)}>{t2}</span>
        </div>
      </div>
      {number(250, "flex-start", 48, 32)}
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>{CHANGES.map((c) => tile(c, 34, true))}</div>
      {footer(34, 22)}
    </div>
  ) : (
    <div style={frame}>
      <Tree height={760} right={-60} top={150} opacity={0.5} />
      {brand(36, false)}
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {eyebrow(22)}
        <div style={{ display: "flex", alignItems: "baseline", fontSize: 112, fontWeight: 700, letterSpacing: -4, lineHeight: 1 }}>
          <span>{t1}</span>
          <span style={{ ...serif(134), marginLeft: 26 }}>{t2}</span>
        </div>
      </div>
      {number(180, "flex-start", 38, 26)}
      <div style={{ display: "flex", gap: 16 }}>{CHANGES.map((c) => tile(c, 24, false))}</div>
      {footer(28, 19)}
    </div>
  );

  return new ImageResponse(element, {
    width,
    height,
    fonts: await loadFonts(),
    headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600" },
  });
}
