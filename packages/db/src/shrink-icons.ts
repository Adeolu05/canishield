// Service icons show at 28 CSS pixels at most (18 to 28 across the site), so
// 96 px covers a 3x phone screen. Sites often serve 256 px or larger icons;
// shrinking them keeps every board row light. SVGs are left as they are.
//
// shrinkPng is used by fetch-icons.ts on every new download. Run this file on
// its own (npm run shrink:icons -w @zecproof/db) to shrink the icons already in
// web/public/service-icons/. It never makes a file bigger or upscales one.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

export const ICON_PX = 96;

/** The PNG at most ICON_PX on its longer side, recompressed. Null if that would not be smaller. */
export async function shrinkPng(bytes: Uint8Array): Promise<Uint8Array | null> {
  const out = await sharp(bytes)
    .resize(ICON_PX, ICON_PX, { fit: "inside", withoutEnlargement: true, kernel: "lanczos3" })
    .png({ compressionLevel: 9, adaptiveFiltering: true, palette: false })
    .toBuffer();
  return out.length < bytes.length ? new Uint8Array(out) : null;
}

async function main() {
  const dir = fileURLToPath(new URL("../../../web/public/service-icons/", import.meta.url));
  let before = 0;
  let after = 0;
  for (const f of readdirSync(dir).filter((n) => /^[a-z0-9-]+\.png$/.test(n)).sort()) {
    const bytes = new Uint8Array(readFileSync(dir + f));
    const small = await shrinkPng(bytes);
    before += bytes.length;
    after += small?.length ?? bytes.length;
    if (small) {
      writeFileSync(dir + f, small);
      console.log(`  shrunk ${f}: ${bytes.length} -> ${small.length} B`);
    }
  }
  console.log(`\nPNG icons: ${before} -> ${after} B. Review them, then commit web/public/service-icons.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
