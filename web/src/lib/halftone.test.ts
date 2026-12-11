import { test } from "node:test";
import assert from "node:assert/strict";
import { CELL, buildField, drawFrame, paintGround, referenceFrame, rnd, type Ctx2D } from "./halftone";

// A tiny software canvas: anti-aliased rectangles by area coverage, source-over in
// premultiplied floats, at a device pixel ratio. Enough to compare two renderers.
class Raster implements Ctx2D {
  fillStyle: Ctx2D["fillStyle"] = "#000";
  rects = 0;
  readonly px: Float64Array;
  constructor(
    readonly w: number,
    readonly h: number,
    readonly dpr: number,
  ) {
    this.px = new Float64Array(w * h * 4);
  }
  private each(x: number, y: number, w: number, h: number, fn: (o: number, cover: number) => void) {
    const [l, t, r, b] = [x * this.dpr, y * this.dpr, (x + w) * this.dpr, (y + h) * this.dpr];
    for (let py = Math.max(0, Math.floor(t)); py < Math.min(this.h, Math.ceil(b)); py++) {
      const cy = Math.min(b, py + 1) - Math.max(t, py);
      for (let px = Math.max(0, Math.floor(l)); px < Math.min(this.w, Math.ceil(r)); px++) {
        const cover = (Math.min(r, px + 1) - Math.max(l, px)) * cy;
        if (cover > 0) fn((py * this.w + px) * 4, cover);
      }
    }
  }
  fillRect(x: number, y: number, w: number, h: number) {
    this.rects++;
    const m = /^rgba\((\d+),(\d+),(\d+),([\d.e-]+)\)$/.exec(String(this.fillStyle));
    assert.ok(m, `unexpected fill ${String(this.fillStyle)}`);
    const [r, g, b, a] = [+m[1] / 255, +m[2] / 255, +m[3] / 255, +m[4]];
    this.each(x, y, w, h, (o, cover) => {
      const k = a * cover;
      const p = this.px;
      p[o] = r * k + p[o] * (1 - k);
      p[o + 1] = g * k + p[o + 1] * (1 - k);
      p[o + 2] = b * k + p[o + 2] * (1 - k);
      p[o + 3] = k + p[o + 3] * (1 - k);
    });
  }
  clearRect(x: number, y: number, w: number, h: number) {
    this.each(x, y, w, h, (o, cover) => {
      for (let c = 0; c < 4; c++) this.px[o + c] *= 1 - cover;
    });
  }
}

/** A made-up tree map: foliage blobs over a trunk band, with soft edges. */
function treeMap(cols: number, rows: number) {
  const map = new Uint8ClampedArray(cols * rows * 4);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      const leaf = Math.max(0, 1 - Math.hypot(x - cols * 0.6, (y - rows * 0.35) * 1.6) / (cols * 0.22));
      const trunk = Math.abs(x - cols * 0.6) < 2 && y > rows * 0.35 ? 0.75 : 0;
      map[i] = Math.round(trunk * 255 * (0.6 + 0.4 * rnd(i + 5)));
      map[i + 1] = Math.round(leaf * 255 * (0.5 + 0.5 * rnd(i + 6)));
      map[i + 3] = 255;
    }
  }
  return map;
}

const cases = [
  { cols: 41, rows: 29, dpr: 1 },
  { cols: 41, rows: 29, dpr: 2 },
  { cols: 33, rows: 37, dpr: 1.5 },
];
const pointers = [
  { x: -9999, y: -9999 }, // no pointer
  { x: 41 * CELL * 0.6, y: 29 * CELL * 0.35 }, // over the foliage, where dots grow into their neighbours
  { x: 3, y: 5 }, // a corner
  { x: 170, y: 120.5 },
];

test("halftone: the fast frame renders the same pixels as the reference", () => {
  for (const { cols, rows, dpr } of cases) {
    const map = treeMap(cols, rows);
    const field = buildField(map, cols, rows);
    const W = Math.round(cols * CELL * dpr);
    const H = Math.round(rows * CELL * dpr);
    const layer = new Raster(W, H, dpr);
    paintGround(layer, field);
    for (const still of [false, true]) {
      for (const t of [0, 1234.5, 98765]) {
        for (const pointer of pointers) {
          const ref = new Raster(W, H, dpr);
          referenceFrame(ref, map, cols, rows, t, pointer, still);
          const fast = new Raster(W, H, dpr);
          fast.px.set(layer.px);
          drawFrame(fast, field, t, pointer, still);
          let worst = 0;
          for (let k = 0; k < ref.px.length; k++) worst = Math.max(worst, Math.abs(ref.px[k] - fast.px[k]));
          assert.ok(worst < 1e-9, `differs by ${worst} at ${cols}x${rows} dpr ${dpr} t ${t} still ${still} pointer ${pointer.x},${pointer.y}`);
          if (pointer.x < 0) assert.ok(fast.rects < ref.rects / 3, `drew ${fast.rects} of ${ref.rects} dots`);
        }
      }
    }
  }
});

test("halftone: every cell is either in the layer or drawn each frame", () => {
  const cols = 41;
  const rows = 29;
  const field = buildField(treeMap(cols, rows), cols, rows);
  const moving = new Set(field.moving);
  for (let c = 0; c < cols * rows; c++) assert.equal(field.kind[c] === 0, !moving.has(c));
  assert.deepEqual([...field.moving], [...field.moving].sort((a, b) => a - b));
});
