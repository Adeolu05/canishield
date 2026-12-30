// Link-preview cards (1200×630), one per page. Chat apps show them about 400px
// wide, so each card is one short headline and one big drawing, in its own colour.
// X trims the image to 2:1 and prints the page title over its bottom-left corner,
// so words stay out of the lowest SAFE pixels on the left.
// Satori supports flexbox only; every multi-child div needs display:flex.
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";
import { BRAND, MARK_CHECK, MARK_SHIELD } from "./brand";
import type { Readiness } from "./evidence";
import { OG_SIZE, iconDataUrl, loadFonts } from "./og";
import { READINESS_VISUAL } from "./present";

const INK = "#18181b";
const PAPER = "#f7f7f5";
const GOLD = "#F4B728";
const SAFE = 112;
const HEAD = "Inter Tight, Geist, sans-serif";

interface Theme {
  bg: string;
  fg: string;
  /** Supporting text: readable on bg, quieter than fg. */
  soft: string;
}
const THEME = {
  gold: { bg: GOLD, fg: INK, soft: "#4a3503" },
  ink: { bg: "#0b0b0c", fg: "#f4f4f5", soft: "#c4c4cb" },
  paper: { bg: PAPER, fg: INK, soft: "#52525b" },
  forest: { bg: "#0f3d22", fg: "#ffffff", soft: "#bfe5cc" },
  mint: { bg: "#86efac", fg: "#052e16", soft: "#14532d" },
  blue: { bg: "#1e40af", fg: "#ffffff", soft: "#cfdcff" },
  sky: { bg: "#bcd3ff", fg: "#111c44", soft: "#26397a" },
  peach: { bg: "#fdba74", fg: "#3b1405", soft: "#6b2a0c" },
  rose: { bg: "#fda4af", fg: "#4c0519", soft: "#7a1130" },
  indigo: { bg: "#312e81", fg: "#ffffff", soft: "#c7d2fe" },
  stone: { bg: "#dedbd4", fg: INK, soft: "#4a4a51" },
} satisfies Record<string, Theme>;
type ThemeName = keyof typeof THEME;

/** Which colour a verdict gets. The tones are the board's own. */
const TONE_THEME: Record<string, ThemeName> = { ok: "mint", shield: "sky", warn: "peach", bad: "rose" };
export const themeForTone = (tone: string): ThemeName => TONE_THEME[tone] ?? "stone";

function Wordmark({ theme }: { theme: ThemeName }) {
  const t: Theme = THEME[theme];
  const onDark = ["ink", "forest", "blue", "indigo"].includes(theme);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <svg width="52" height="52" viewBox="0 0 32 32">
        <path d={MARK_SHIELD} fill={onDark ? GOLD : t.fg} />
        <path d={MARK_CHECK} fill="none" stroke={onDark ? INK : t.bg} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div style={{ display: "flex", fontFamily: HEAD, fontSize: 38, fontWeight: 700, letterSpacing: -1 }}>{BRAND.name}</div>
    </div>
  );
}

/** Words on the left, a drawing on the right that may run off the edge. */
async function poster({
  theme,
  title,
  size = 96,
  sub,
  tag,
  art,
  textWidth = 640,
  live = false,
}: {
  theme: ThemeName;
  title: string[];
  size?: number;
  sub?: string;
  /** A small label beside the wordmark ("Testnet"). */
  tag?: string;
  art: ReactNode;
  textWidth?: number;
  /** Drawn from the database per request: let the host keep it for five minutes. */
  live?: boolean;
}) {
  const t: Theme = THEME[theme];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", overflow: "hidden", background: t.bg, color: t.fg, fontFamily: "Geist, sans-serif" }}>
        {art}
        <div style={{ display: "flex", flexDirection: "column", width: textWidth, height: 630 - SAFE, padding: "46px 0 0 60px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Wordmark theme={theme} />
            {tag && (
              <div style={{ display: "flex", padding: "4px 16px 6px", borderRadius: 12, background: t.fg, color: t.bg, fontSize: 28, fontWeight: 600 }}>{tag}</div>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: 22 }}>
            <div style={{ display: "flex", flexDirection: "column", fontFamily: HEAD, fontSize: size, fontWeight: 700, lineHeight: 0.96, letterSpacing: size * -0.035 }}>
              {title.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </div>
            {sub && <div style={{ display: "flex", fontSize: 34, fontWeight: 500, lineHeight: 1.2, color: t.soft }}>{sub}</div>}
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts(), headers: live ? { "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=600" } : undefined },
  );
}

/** A drawing placed at a fixed spot. */
function Art({ x, y, w, h, vb, rotate = 0, children }: { x: number; y: number; w: number; h: number; vb: string; rotate?: number; children: ReactNode }) {
  return (
    <div style={{ display: "flex", position: "absolute", left: x, top: y, width: w, height: h, transform: `rotate(${rotate}deg)` }}>
      <svg width={w} height={h} viewBox={vb}>
        {children}
      </svg>
    </div>
  );
}

type Verdict = Readiness;
const BADGE: Record<Verdict, { bg: string; path: string }> = {
  ironwood: { bg: "#15803d", path: "M9.5 16.5l4.3 4.3 8.7-9.2" },
  shielded_other: { bg: "#1e40af", path: "M9.5 16.5l4.3 4.3 8.7-9.2" },
  transparent_only: { bg: "#c2410c", path: "M16 8.5v9.5M16 22.8v.2" },
  rejected: { bg: "#be123c", path: "M11 11l10 10M21 11L11 21" },
  untested: { bg: "#71717a", path: "M10.5 16h11" },
};

function Badge({ verdict, size }: { verdict: Verdict; size: number }) {
  const b = BADGE[verdict];
  return (
    <svg width={size} height={size} viewBox="0 0 32 32">
      <circle cx="16" cy="16" r="15" fill={b.bg} stroke="#ffffff" strokeWidth="2.4" />
      <path d={b.path} fill="none" stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export interface WallTile {
  slug: string;
  verdict: Verdict;
}

/**
 * Which services go on the wall, and in what order: tested ones first, then
 * the verdicts are dealt out in turn so no colour clumps together. Pure.
 */
export function wallOrder<T extends WallTile>(all: T[], max: number): T[] {
  const tested = all.filter((s) => s.verdict !== "untested");
  const picked = [...tested, ...all.filter((s) => s.verdict === "untested")].slice(0, max);
  const groups = new Map<Verdict, T[]>();
  for (const s of picked) groups.set(s.verdict, [...(groups.get(s.verdict) ?? []), s]);
  // Spread each group evenly over 0..1, then read the tiles off in that order.
  return [...groups.values()]
    .flatMap((g) => g.map((s, i) => ({ s, at: (i + 0.5) / g.length })))
    .sort((a, b) => a.at - b.at || a.s.slug.localeCompare(b.s.slug))
    .map(({ s }) => s);
}

/** The board: a wall of real logos, each wearing its current verdict. */
export async function boardCard({ network, tiles, proven, total }: { network: "mainnet" | "testnet"; tiles: WallTile[]; proven: number; total: number }) {
  const withIcon = (await Promise.all(tiles.map(async (s) => ({ ...s, icon: await iconDataUrl(s.slug) })))).filter((s) => s.icon);
  // A short board (testnet) gets a few big tiles, fully in view; a long one fills a wall that runs off the edges.
  const few = withIcon.length < 12;
  const { cols, tile, gap, left, top, steps } = few
    ? { cols: 2, tile: 206, gap: 44, left: 664, top: 78, steps: [0, 36] }
    : { cols: 4, tile: 146, gap: 30, left: 640, top: -118, steps: [0, 88, 30, 118] };
  const wall = wallOrder(withIcon, few ? 4 : cols * 5);
  const columns = Array.from({ length: cols }, (_, c) => wall.filter((_, i) => i % cols === c));
  const testnet = network === "testnet";
  return poster({
    live: true,
    theme: testnet ? "indigo" : "gold",
    tag: testnet ? "Testnet" : undefined,
    title: testnet ? ["The dress", "rehearsal", "board"] : ["Who can", "send ZEC", "privately?"],
    size: 104,
    sub: testnet ? "Practice runs, free test coins." : `${proven} proven on-chain. ${total} tracked.`,
    textWidth: 600,
    // Upright tiles in stepped columns: Satori clips images inside a rotated box.
    art: (
      <div style={{ display: "flex", position: "absolute", left, top, gap }}>
        {columns.map((col, c) => (
          <div key={c} style={{ display: "flex", flexDirection: "column", gap, marginTop: steps[c] }}>
            {col.map((s) => (
              <div key={s.slug} style={{ display: "flex", position: "relative", width: tile, height: tile }}>
                <div style={{ display: "flex", width: tile, height: tile, borderRadius: Math.round(tile * 0.233), overflow: "hidden", background: "#ffffff", alignItems: "center", justifyContent: "center" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- Satori renders <img>, not next/image */}
                  <img src={s.icon} width={tile} height={tile} alt="" style={{ objectFit: "contain" }} />
                </div>
                <div style={{ display: "flex", position: "absolute", right: -14, bottom: -14 }}>
                  <Badge verdict={s.verdict} size={Math.round(tile * 0.4)} />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    ),
  });
}

/** A verdict in words a newcomer knows. The precise wording is on the page and in the line below. Pure. */
export function headlineFor(verdict: Verdict, network: "mainnet" | "testnet"): string[] {
  const coin = network === "testnet" ? "TAZ" : "ZEC";
  switch (verdict) {
    case "ironwood":
      return [`Sends ${coin}`, "privately"];
    case "shielded_other":
      return [`Sends ${coin}`, "privately,", "older pool"];
    case "transparent_only":
      return ["Public", `${coin} only`];
    case "rejected":
      return ["Refuses", "shielded", "addresses"];
    case "untested":
      return ["Not tested", "yet"];
  }
}

/** The line under a verdict: what it rests on, in sentence case, cut at a word so it never runs past three lines. Pure. */
export function serviceLine(detail: string | undefined, deposits: string | undefined): string | undefined {
  const cut = (x: string, max: number) => (x.length <= max ? x : `${x.slice(0, x.lastIndexOf(" ", max - 1)).replace(/[;,:(\s]+$/, "")}…`);
  const first = detail ? `${detail[0].toUpperCase()}${cut(detail.slice(1), deposits ? 60 : 96)}` : "";
  return [first, deposits ? `Deposits: ${deposits.toLowerCase()}` : ""].filter(Boolean).join(first.endsWith("…") ? " " : ". ") || undefined;
}

/** One service: its logo, big, on the colour of its verdict. */
export async function serviceCard({
  network,
  slug,
  name,
  verdict,
  detail,
  deposits,
}: {
  network: "mainnet" | "testnet";
  slug: string;
  name: string;
  verdict: Verdict;
  detail?: string;
  /** The newest deposit check in a few words, when there is one. */
  deposits?: string;
}) {
  const icon = await iconDataUrl(slug);
  const theme = themeForTone(READINESS_VISUAL[verdict].tone);
  const t: Theme = THEME[theme];
  const letter = (name.match(/[\p{L}\p{N}]/u)?.[0] ?? "?").toUpperCase();
  const lines = headlineFor(verdict, network);
  return poster({
    live: true,
    theme,
    tag: network === "testnet" ? "Testnet" : undefined,
    title: lines,
    size: lines.length > 2 ? 92 : 112,
    sub: serviceLine(detail, deposits),
    textWidth: 740,
    art: (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", position: "absolute", left: 790, top: 0, width: 350, height: 630, justifyContent: "center", gap: 36 }}>
        <div style={{ display: "flex", position: "relative", width: 300, height: 300 }}>
        <div style={{ display: "flex", width: 300, height: 300, borderRadius: 70, overflow: "hidden", background: "#ffffff", alignItems: "center", justifyContent: "center" }}>
          {icon ? (
            // eslint-disable-next-line @next/next/no-img-element -- Satori renders <img>, not next/image
            <img src={icon} width={300} height={300} alt="" style={{ objectFit: "contain" }} />
          ) : (
            <div style={{ display: "flex", fontFamily: HEAD, fontSize: 170, fontWeight: 700, color: INK }}>{letter}</div>
          )}
        </div>
          <div style={{ display: "flex", position: "absolute", right: -30, bottom: -26 }}>
            <Badge verdict={verdict} size={118} />
          </div>
        </div>
        <div style={{ display: "flex", fontFamily: HEAD, fontSize: name.length > 14 ? 38 : 50, fontWeight: 700, letterSpacing: -1.4, color: t.fg, textAlign: "center" }}>{name}</div>
      </div>
    ),
  });
}

/** Paper with a torn bottom edge, for receipts. */
const PAPER_EDGE = `M0 0H400V500${Array.from({ length: 10 }, (_, i) => `L${380 - i * 40} 524L${360 - i * 40} 500`).join("")}Z`;

function Receipt({ x, y, rotate, rows, stamp }: { x: number; y: number; rotate: number; rows: [string, string][]; stamp: string }) {
  return (
    <div style={{ display: "flex", position: "absolute", left: x, top: y, width: 440, height: 577, transform: `rotate(${rotate}deg)` }}>
      <svg width="440" height="577" viewBox="0 0 400 524" style={{ position: "absolute", left: 0, top: 0 }}>
        <path d={PAPER_EDGE} fill="#ffffff" />
      </svg>
      <div style={{ display: "flex", flexDirection: "column", width: 440, padding: "44px 40px", gap: 24, color: INK }}>
        {rows.map(([k, v]) => (
          <div key={k} style={{ display: "flex", flexDirection: "column", paddingBottom: 20, borderBottom: "3px dashed #d6d3cc" }}>
            <span style={{ fontSize: 25, color: "#52525b" }}>{k}</span>
            <span style={{ fontFamily: HEAD, fontSize: 40, fontWeight: 700, letterSpacing: -1 }}>{v}</span>
          </div>
        ))}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ display: "flex", width: 62, height: 62, borderRadius: 31, background: "#15803d", alignItems: "center", justifyContent: "center" }}>
            <svg width="54" height="54" viewBox="0 0 32 32">
              <path d="M9 16.5l4.6 4.6 9.4-9.9" fill="none" stroke="#fff" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span style={{ fontFamily: HEAD, fontSize: 34, fontWeight: 700, letterSpacing: -0.8, color: "#15803d" }}>{stamp}</span>
        </div>
      </div>
    </div>
  );
}

/** A published test result: where the payment landed. */
export async function receiptCard({ network, name, pool, tone, rows }: { network: "mainnet" | "testnet"; name: string; pool: string; tone: string; rows: [string, string][] }) {
  return poster({
    live: true,
    theme: themeForTone(tone),
    tag: network === "testnet" ? "Testnet" : undefined,
    title: [name, "landed in", `${pool}.`],
    size: Math.min(104, Math.floor(1130 / Math.max(name.length, pool.length + 1, 10))),
    textWidth: 660,
    art: <Receipt x={706} y={70} rotate={5} rows={rows} stamp="Verified on-chain" />,
  });
}

/** One coin with the site's check on it. Called as a function: Satori takes only plain elements inside an svg. */
function coin(cx: number, cy: number, r = 62) {
  const k = (r * 1.25) / 16;
  return (
    <g key={`${cx}-${cy}`}>
      <circle cx={cx} cy={cy} r={r} fill={GOLD} />
      <circle cx={cx} cy={cy} r={r * 0.8} fill="none" stroke="#b27f06" strokeWidth={r * 0.07} />
      <path d={MARK_CHECK} transform={`translate(${cx - 16 * k} ${cy - 16 * k}) scale(${k})`} fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

export const supportCard = () =>
  poster({
    theme: "forest",
    title: ["Keep the", "checks", "running."],
    size: 106,
    sub: "Donations never change a result.",
    art: (
      <Art x={620} y={0} w={560} h={630} vb="0 0 560 630">
        <defs>
          <clipPath id="jar">
            <path d={MARK_SHIELD} transform="translate(8 104) scale(17)" />
          </clipPath>
        </defs>
        <path d={MARK_SHIELD} transform="translate(8 104) scale(17)" fill="#0a2c18" />
        <g clipPath="url(#jar)">
          {coin(280, 556)}
          {coin(194, 500)}
          {coin(366, 502)}
          {coin(279, 446)}
          {coin(146, 408)}
          {coin(414, 404)}
          {coin(330, 356)}
          {coin(214, 352)}
        </g>
        <path d={MARK_SHIELD} transform="translate(8 104) scale(17)" fill="none" stroke="#86efac" strokeWidth="0.8" strokeLinejoin="round" />
        {coin(264, 224)}
        {coin(352, 66)}
      </Art>
    ),
  });

export const statusCard = () =>
  poster({
    theme: "mint",
    title: ["Can I move", "ZEC right", "now?"],
    size: 108,
    sub: "Exchanges, checked every 5 minutes.",
    textWidth: 680,
    art: (
      <div style={{ display: "flex", position: "absolute", left: 712, top: 0, height: 630, gap: 28, alignItems: "flex-start" }}>
        {[
          { label: "In", bg: "#052e16", fg: "#86efac", d: "M12 4v15M5 12.5l7 7 7-7", top: 112 },
          { label: "Out", bg: "#ffffff", fg: "#052e16", d: "M12 20V5M5 11.5l7-7 7 7", top: -58 },
        ].map((a) => (
          <div key={a.label} style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", width: 206, height: 576, marginTop: a.top, padding: a.top < 0 ? "110px 0 52px" : "56px 0 100px", borderRadius: 60, background: a.bg, color: a.fg }}>
            <svg width="176" height="300" viewBox="0 0 24 24" preserveAspectRatio="xMidYMid meet">
              <path d={a.d} fill="none" stroke={a.fg} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div style={{ display: "flex", fontFamily: HEAD, fontSize: 64, fontWeight: 700, letterSpacing: -2 }}>{a.label}</div>
          </div>
        ))}
      </div>
    ),
  });

export const aboutCard = () =>
  poster({
    theme: "paper",
    title: ["Every", "verified", "result has", "a receipt."],
    size: 98,
    art: (
      <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: 1200, height: 630 }}>
        <div style={{ display: "flex", position: "absolute", left: 640, top: -60, width: 760, height: 760, borderRadius: 380, background: GOLD }} />
        <Receipt
          x={708}
          y={72}
          rotate={-6}
          rows={[
            ["Sent to", "One-time address"],
            ["Landed in", "Ironwood"],
            ["Proof", "A public txid"],
          ]}
          stamp="Check it yourself"
        />
      </div>
    ),
  });

const CODE: [string, string][] = [
  ["name", "Cake Wallet"],
  ["verdict", "private"],
  ["pool", "ironwood"],
];
export const developersCard = () =>
  poster({
    theme: "indigo",
    title: ["Put the", "answers in", "your app."],
    size: 104,
    sub: "One JSON file. No key, no tracking.",
    textWidth: 640,
    art: (
      <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 650, top: 104, width: 680, height: 440, borderRadius: 34, background: "#0b0b0c", padding: "40px 44px", transform: "rotate(-4deg)", fontFamily: "Geist Mono, monospace", fontSize: 38, fontWeight: 500, color: "#f4f4f5", lineHeight: 1.55 }}>
        <div style={{ display: "flex", gap: 14, marginBottom: 14 }}>
          {["#fda4af", GOLD, "#86efac"].map((c) => (
            <div key={c} style={{ display: "flex", width: 24, height: 24, borderRadius: 12, background: c }} />
          ))}
        </div>
        <span>{"{"}</span>
        {CODE.map(([k, v]) => (
          <div key={k} style={{ display: "flex", paddingLeft: 40 }}>
            <span style={{ color: "#a5b4fc" }}>{`"${k}"`}</span>
            <span style={{ marginRight: 20 }}>:</span>
            <span style={{ color: k === "verdict" ? "#86efac" : GOLD }}>{`"${v}"`}</span>
          </div>
        ))}
        <span>{"}"}</span>
      </div>
    ),
  });

export const privacyCard = () =>
  poster({
    theme: "ink",
    title: ["We collect", "almost", "nothing."],
    size: 106,
    sub: "No accounts, no ads, no tracking.",
    art: (
      <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 690, top: 62, width: 600, gap: 22, transform: "rotate(-3deg)" }}>
        {(
          [
            ["Your name", 330],
            ["Your email", 400],
            ["Your seed phrase", 470],
          ] as [string, number][]
        ).map(([label, w]) => (
          <div key={label} style={{ display: "flex", flexDirection: "column", gap: 14, padding: "24px 32px 30px", borderRadius: 30, background: PAPER, color: INK }}>
            <span style={{ fontSize: 30, fontWeight: 500, color: "#52525b" }}>{label}</span>
            <div style={{ display: "flex", width: w, height: 54, borderRadius: 8, background: INK }} />
          </div>
        ))}
      </div>
    ),
  });

export const termsCard = () =>
  poster({
    theme: "stone",
    title: ["A record,", "not a", "promise."],
    size: 112,
    art: (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", position: "absolute", left: 640, top: 150, padding: "34px 44px 40px", border: "16px solid #9f1239", borderRadius: 40, color: "#9f1239", fontFamily: HEAD, fontWeight: 700, lineHeight: 0.95, transform: "rotate(-11deg)" }}>
        <span style={{ fontSize: 84, letterSpacing: -2 }}>Check the</span>
        <span style={{ fontSize: 190, letterSpacing: -8 }}>date</span>
      </div>
    ),
  });

export const testCard = (network: "mainnet" | "testnet" = "mainnet") =>
  poster({
    theme: "blue",
    tag: network === "testnet" ? "Testnet" : undefined,
    title: ["Test a", "service", "yourself."],
    size: 106,
    sub: "Send a little. See where it lands.",
    art: (
      <div style={{ display: "flex", position: "absolute", left: 650, top: 0, width: 550, height: 630 }}>
        <svg width="550" height="630" viewBox="0 0 550 630" style={{ position: "absolute", left: 0, top: 0 }}>
          <path d="M8 74C80 -10 226 20 268 214" fill="none" stroke="#ffffff" strokeWidth="9" strokeLinecap="round" strokeDasharray="2 26" />
        </svg>
        <div style={{ display: "flex", position: "absolute", left: 0, bottom: -30, gap: 20, alignItems: "flex-end" }}>
          {[
            { label: "Public", h: 250, bg: "#3b5fd0", fg: "#ffffff" },
            { label: "Ironwood", h: 330, bg: GOLD, fg: INK },
            { label: "Orchard", h: 210, bg: "#3b5fd0", fg: "#ffffff" },
          ].map((p) => (
            <div key={p.label} style={{ display: "flex", justifyContent: "center", width: p.label === "Ironwood" ? 196 : 158, height: p.h, borderRadius: 34, background: p.bg, color: p.fg, paddingTop: p.label === "Ironwood" ? 92 : 28, fontFamily: HEAD, fontSize: 36, fontWeight: 700, letterSpacing: -1 }}>
              {p.label}
            </div>
          ))}
        </div>
        <svg width="180" height="180" viewBox="0 0 180 180" style={{ position: "absolute", left: 186, top: 222 }}>
          <circle cx="90" cy="90" r="84" fill="#ffffff" />
          <path d={MARK_CHECK} transform="translate(-14 -14) scale(6.5)" fill="none" stroke="#1e40af" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    ),
  });

export const depositCard = () =>
  poster({
    theme: "sky",
    title: ["Can a", "shielded wallet", "deposit here?"],
    size: 92,
    sub: "Send one small deposit to find out.",
    textWidth: 720,
    art: (
      <Art x={740} y={0} w={420} h={630} vb="0 0 420 630">
        <path d="M210 -40V300M96 206L210 320L324 206" fill="none" stroke="#1e40af" strokeWidth="76" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M34 400V500a56 56 0 0 0 56 56H330a56 56 0 0 0 56 -56V400" fill="none" stroke="#111c44" strokeWidth="52" strokeLinecap="round" />
      </Art>
    ),
  });

export const outcomeCard = () =>
  poster({
    theme: "peach",
    title: ["Sent shielded", "ZEC? Say what", "happened."],
    size: 90,
    sub: "Your report helps the next person.",
    textWidth: 700,
    art: (
      <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: 1200, height: 630 }}>
        {[
          { label: "Credited", x: 732, y: 56, r: -5, bg: "#15803d", fg: "#ffffff" },
          { label: "Held", x: 900, y: 226, r: 4, bg: PAPER, fg: "#3b1405" },
          { label: "Refused", x: 742, y: 408, r: -4, bg: "#9f1239", fg: "#ffffff" },
        ].map((b) => (
          <div key={b.label} style={{ display: "flex", position: "absolute", left: b.x, top: b.y, transform: `rotate(${b.r}deg)` }}>
            <svg width="70" height="60" viewBox="0 0 70 60" style={{ position: "absolute", bottom: -34, left: 44 }}>
              <path d="M0 0H64L8 58Z" fill={b.bg} />
            </svg>
            <div style={{ display: "flex", padding: "18px 44px 26px", borderRadius: 44, background: b.bg, color: b.fg, fontFamily: HEAD, fontSize: 82, fontWeight: 700, letterSpacing: -3 }}>{b.label}</div>
          </div>
        ))}
      </div>
    ),
  });
