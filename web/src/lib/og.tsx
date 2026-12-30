// Shared parts of the link-preview images (1200×630): fonts, service logos, and
// the /sapling card. The other pages' cards are in cards.tsx.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import icons from "./service-icons.json";
import { BRAND, MARK_CHECK, MARK_SHIELD } from "./brand";

export const OG_SIZE = { width: 1200, height: 630 };

type Font = { name: string; data: Buffer; weight: 400 | 500 | 600 | 700; style: "normal" };
let fonts: Promise<Font[]> | undefined;
/** Geist from assets/fonts (traced into these functions by next.config). A failed read falls back to the default font. */
export async function loadFonts(): Promise<Font[]> {
  const dir = join(process.cwd(), "assets", "fonts");
  fonts ??= Promise.all([
    readFile(join(dir, "Geist-Regular.ttf")).then((data): Font => ({ name: "Geist", data, weight: 400, style: "normal" })),
    readFile(join(dir, "Geist-Medium.ttf")).then((data): Font => ({ name: "Geist", data, weight: 500, style: "normal" })),
    readFile(join(dir, "Geist-SemiBold.ttf")).then((data): Font => ({ name: "Geist", data, weight: 600, style: "normal" })),
    readFile(join(dir, "InterTight-Bold.ttf")).then((data): Font => ({ name: "Inter Tight", data, weight: 700, style: "normal" })),
    readFile(join(dir, "GeistMono-Medium.ttf")).then((data): Font => ({ name: "Geist Mono", data, weight: 500, style: "normal" })),
  ]).catch(() => {
    fonts = undefined;
    return [];
  });
  return fonts;
}

const ICONS: Record<string, string> = icons;
/** A service's logo as a data URL, read from public/service-icons; undefined when it has none. */
export async function iconDataUrl(slug: string): Promise<string | undefined> {
  const src = ICONS[slug];
  if (!src) return undefined;
  try {
    const bytes = await readFile(join(process.cwd(), "public", src));
    return `data:${src.endsWith(".svg") ? "image/svg+xml" : "image/png"};base64,${bytes.toString("base64")}`;
  } catch {
    return undefined;
  }
}

// Light-theme tokens, for cards made to be shared on social (the /sapling guide).
const L = {
  bg: "#f7f7f5",
  surface: "#ffffff",
  line: "#e4e2dd",
  fg: "#18181b",
  muted: "#52525b",
  subtle: "#64646c",
  accent: "#a16207",
};
const LIGHT_TONE: Record<string, { fg: string; bg: string }> = {
  ok: { fg: "#15803d", bg: "#e8f5ec" },
  warn: { fg: "#9a3412", bg: "#fdf0e6" },
  bad: { fg: "#9f1239", bg: "#fdecef" },
  neutral: { fg: "#52525b", bg: "#f2f1ee" },
};

export interface WalletRow {
  slug: string;
  name: string;
  status: string;
  tone: keyof typeof LIGHT_TONE;
}

/** The /sapling guide's card, light: which wallets can move Sapling ZEC to Ironwood. */
export async function saplingCard({ rows, checked }: { rows: WalletRow[]; checked: string }) {
  const [loaded, icons] = await Promise.all([loadFonts(), Promise.all(rows.map((r) => iconDataUrl(r.slug)))]);
  // 526px between the card's paddings, 10px between rows: more wallets, shorter rows.
  const rowHeight = Math.min(78, Math.floor((526 - 10 * (rows.length - 1)) / rows.length));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: "52px 60px",
          gap: 48,
          background: L.bg,
          backgroundImage: "radial-gradient(60% 70% at 0% 0%, rgba(244,183,40,0.22), rgba(244,183,40,0) 70%)",
          color: L.fg,
          fontFamily: "Geist, sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 470 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <svg width="40" height="40" viewBox="0 0 32 32">
              <path d={MARK_SHIELD} fill="#F4B728" />
              <path d={MARK_CHECK} fill="none" stroke="#18181B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div style={{ display: "flex", fontSize: 28, fontWeight: 600, letterSpacing: -0.5 }}>
              <span>Can I</span>
              <span style={{ color: L.accent, marginLeft: 8 }}>Shield?</span>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", fontFamily: "Geist Mono, monospace", fontSize: 19, fontWeight: 500, color: L.accent, letterSpacing: 3 }}>
              AFTER NU8
            </div>
            <div style={{ display: "flex", flexDirection: "column", fontSize: 64, fontWeight: 600, lineHeight: 1.04, letterSpacing: -2 }}>
              <span>Moving out</span>
              <span>of Sapling</span>
            </div>
            <div style={{ display: "flex", fontSize: 26, lineHeight: 1.3, color: L.muted }}>Which wallets can move Sapling ZEC to Ironwood today. Every row sourced.</div>
          </div>
          <div style={{ display: "flex", fontFamily: "Geist Mono, monospace", fontSize: 18, color: L.subtle }}>
            {`${BRAND.url.replace("https://", "")}/sapling · checked ${checked}`}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 10, flex: 1 }}>
          {rows.map((r, i) => {
            const t = LIGHT_TONE[r.tone] ?? LIGHT_TONE.neutral;
            return (
              <div
                key={r.slug}
                style={{ display: "flex", alignItems: "center", height: rowHeight, padding: "0 22px", gap: 18, borderRadius: 18, background: L.surface, border: `1.5px solid ${L.line}` }}
              >
                {icons[i] ? (
                  <div style={{ display: "flex", width: 52, height: 52, borderRadius: 12, overflow: "hidden", border: `1px solid ${L.line}`, background: "#ffffff" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- Satori renders <img>, not next/image */}
                    <img src={icons[i]} width={52} height={52} alt="" style={{ objectFit: "contain" }} />
                  </div>
                ) : (
                  <div style={{ display: "flex", width: 52, height: 52, borderRadius: 12, background: "#f2f1ee", alignItems: "center", justifyContent: "center", fontSize: 26, fontWeight: 600, color: L.muted }}>
                    {r.name[0]}
                  </div>
                )}
                <div style={{ display: "flex", flex: 1, fontSize: 30, fontWeight: 600, letterSpacing: -0.6 }}>{r.name}</div>
                <div
                  style={{
                    display: "flex",
                    padding: "8px 16px",
                    borderRadius: 999,
                    background: t.bg,
                    color: t.fg,
                    fontFamily: "Geist Mono, monospace",
                    fontSize: 18,
                    fontWeight: 500,
                    letterSpacing: 2,
                  }}
                >
                  {r.status.toUpperCase()}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: loaded },
  );
}
