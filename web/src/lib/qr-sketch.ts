// A QR-shaped dot pattern for the "preparing address" wait. It is decoration,
// not a code: three finder squares in the usual corners and seeded noise in
// between, so it reads as "a QR is on its way" and never scans as one. Pure
// and seeded by the test id, so every refresh draws the same picture.

/** Modules per side (a version 1 QR is 21 x 21). */
export const SKETCH_SIZE = 21;

export interface SketchDot {
  x: number;
  y: number;
  /** Part of a finder square: drawn steady, not in the wave. */
  finder: boolean;
}

function seedFrom(text: string) {
  // FNV-1a, 32 bit.
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FINDER_ORIGINS: [number, number][] = [
  [0, 0],
  [SKETCH_SIZE - 7, 0],
  [0, SKETCH_SIZE - 7],
];

/** "on", "off" (the light ring and separator) or null when (x, y) is outside every finder zone. */
function finderModule(x: number, y: number): "on" | "off" | null {
  for (const [ox, oy] of FINDER_ORIGINS) {
    const dx = x - ox;
    const dy = y - oy;
    // The 7 x 7 square plus its one-module light separator.
    if (dx < -1 || dx > 7 || dy < -1 || dy > 7) continue;
    if (dx < 0 || dx > 6 || dy < 0 || dy > 6) return "off";
    const ring = dx === 0 || dx === 6 || dy === 0 || dy === 6;
    const core = dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4;
    return ring || core ? "on" : "off";
  }
  return null;
}

/** The dots to draw for a seed: the same seed always gives the same dots. */
export function qrSketch(seed: string): SketchDot[] {
  const random = mulberry32(seedFrom(seed));
  const dots: SketchDot[] = [];
  for (let y = 0; y < SKETCH_SIZE; y++) {
    for (let x = 0; x < SKETCH_SIZE; x++) {
      const finder = finderModule(x, y);
      // Draw from the generator for every module, so the noise does not shift with the finder zones.
      const on = random() < 0.46;
      if (finder === "on") dots.push({ x, y, finder: true });
      else if (finder === null && on) dots.push({ x, y, finder: false });
    }
  }
  return dots;
}
