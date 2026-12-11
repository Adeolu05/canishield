// The /nu8 hero's dot field, kept apart from the canvas wiring so it can be tested.
// Most dots are the faint ground grid, which never changes; those are painted once
// per resize into a layer and copied each frame. A frame then draws only the dots
// that move: the tree, the sparkling ground dots and anything near the pointer.
// The look is defined by referenceFrame (every dot, every frame); drawFrame must
// render the same pixels, and halftone.test.ts checks that it does.

export const CELL = 8; // px between dot centres, in CSS pixels
const REACH = 160; // px around the pointer that brighten
const GROUND = "243,238,227";
const GROUND_STYLE = `rgba(${GROUND},0.07)`;
const GROUND_R = 0.75;

export function rnd(i: number) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** The few canvas calls the field uses, so tests can pass a recorder. */
export interface Ctx2D {
  fillStyle: string | CanvasGradient | CanvasPattern;
  fillRect(x: number, y: number, w: number, h: number): void;
  clearRect(x: number, y: number, w: number, h: number): void;
}

export interface Pointer {
  x: number;
  y: number;
}

/** Every dot drawn, every frame: the original renderer, and the definition of the look. */
export function referenceFrame(ctx: Ctx2D, map: ArrayLike<number>, cols: number, rows: number, t: number, pointer: Pointer, still: boolean) {
  ctx.clearRect(0, 0, cols * CELL, rows * CELL);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      const trunk = map[i] / 255;
      const leaf = map[i + 1] / 255;
      const px = x * CELL + CELL / 2;
      const py = y * CELL + CELL / 2;
      const d = Math.hypot(px - pointer.x, py - pointer.y);
      const near = d < REACH ? (1 - d / REACH) ** 2 : 0;
      const shimmer = still ? 1 : 0.78 + 0.22 * Math.sin(t * 0.0016 + rnd(i) * 6.28);
      let a = 0;
      let r = 0;
      let col = "";
      if (leaf > 0.04) {
        a = Math.min(1, leaf * 1.15) * shimmer;
        r = 0.9 + leaf * 2.4;
        // gold foliage, with a few green dots: Ironwood keeps growing
        col = rnd(i + 1) > 0.93 ? "61,220,151" : "244,183,40";
      } else if (trunk > 0.04) {
        a = trunk * 0.85 * shimmer;
        r = 0.9 + trunk * 1.9;
        col = "196,140,60";
      } else {
        // the faint ground grid everywhere else
        a = 0.07 + (rnd(i + 2) > 0.985 ? 0.25 * (still ? 1 : 0.5 + 0.5 * Math.sin(t * 0.002 + rnd(i) * 9)) : 0);
        r = GROUND_R;
        col = GROUND;
      }
      a = Math.min(1, a + near * 0.6);
      r += near * 1.4;
      if (a < 0.03) continue;
      ctx.fillStyle = `rgba(${col},${a})`;
      ctx.fillRect(px - r, py - r, r * 2, r * 2);
    }
  }
}

const Kind = { Ground: 0, Sparkle: 1, Leaf: 2, Trunk: 3 } as const;

export interface Field {
  cols: number;
  rows: number;
  kind: Uint8Array;
  /** Cells that change every frame, in drawing order. */
  moving: Uint32Array;
  /** Per cell, the same values the reference computes, worked out once. */
  tone: Float64Array; // leaf or trunk value
  phase: Float64Array; // rnd(i) * 6.28 for the tree, rnd(i) * 9 for sparkles
  colour: string[];
}

/** Sorts each cell once, from the tree map (red = trunk, green = foliage). */
export function buildField(map: ArrayLike<number>, cols: number, rows: number): Field {
  const n = cols * rows;
  const kind = new Uint8Array(n);
  const tone = new Float64Array(n);
  const phase = new Float64Array(n);
  const colour: string[] = new Array(n).fill(GROUND);
  const moving: number[] = [];
  for (let c = 0; c < n; c++) {
    const i = c * 4;
    const trunk = map[i] / 255;
    const leaf = map[i + 1] / 255;
    if (leaf > 0.04) {
      kind[c] = Kind.Leaf;
      tone[c] = leaf;
      phase[c] = rnd(i) * 6.28;
      colour[c] = rnd(i + 1) > 0.93 ? "61,220,151" : "244,183,40";
    } else if (trunk > 0.04) {
      kind[c] = Kind.Trunk;
      tone[c] = trunk;
      phase[c] = rnd(i) * 6.28;
      colour[c] = "196,140,60";
    } else if (rnd(i + 2) > 0.985) {
      kind[c] = Kind.Sparkle;
      phase[c] = rnd(i) * 9;
    } else continue;
    moving.push(c);
  }
  return { cols, rows, kind, moving: Uint32Array.from(moving), tone, phase, colour };
}

/** The ground grid's still dots: paint once into a layer, copy each frame. */
export function paintGround(ctx: Ctx2D, f: Field) {
  ctx.fillStyle = GROUND_STYLE;
  for (let c = 0; c < f.kind.length; c++) {
    if (f.kind[c] !== Kind.Ground) continue;
    const px = (c % f.cols) * CELL + CELL / 2;
    const py = Math.floor(c / f.cols) * CELL + CELL / 2;
    ctx.fillRect(px - GROUND_R, py - GROUND_R, GROUND_R * 2, GROUND_R * 2);
  }
}

/**
 * Draws one frame over a canvas that already holds the ground layer. Ground dots near
 * the pointer are cleared and redrawn brighter. A tree dot can spill into the next
 * cell, but never far enough to touch a ground dot, so only the moving dots need
 * the reference's drawing order.
 */
export function drawFrame(ctx: Ctx2D, f: Field, t: number, pointer: Pointer, still: boolean) {
  const { cols, rows, kind, moving, tone, phase, colour } = f;
  // the cells whose centres can be within REACH of the pointer
  const x0 = Math.max(0, Math.floor((pointer.x - REACH) / CELL));
  const x1 = Math.min(cols - 1, Math.ceil((pointer.x + REACH) / CELL));
  const y0 = Math.max(0, Math.floor((pointer.y - REACH) / CELL));
  const y1 = Math.min(rows - 1, Math.ceil((pointer.y + REACH) / CELL));
  const nearOf = (x: number, y: number) => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return 0;
    const d = Math.hypot(x * CELL + CELL / 2 - pointer.x, y * CELL + CELL / 2 - pointer.y);
    return d < REACH ? (1 - d / REACH) ** 2 : 0;
  };
  const dot = (x: number, y: number, col: string, a: number, r: number) => {
    if (a < 0.03) return;
    const px = x * CELL + CELL / 2;
    const py = y * CELL + CELL / 2;
    ctx.fillStyle = `rgba(${col},${a})`;
    ctx.fillRect(px - r, py - r, r * 2, r * 2);
  };

  const hasNear = x0 <= x1 && y0 <= y1;
  // First take the near ground dots out of the layer (2 px of margin, so the layer's
  // anti-aliased edge goes too, at any zoom). Nothing drawn this frame is touched.
  if (hasNear) {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (kind[y * cols + x] !== Kind.Ground || nearOf(x, y) === 0) continue;
        const px = x * CELL + CELL / 2;
        const py = y * CELL + CELL / 2;
        ctx.clearRect(px - GROUND_R - 2, py - GROUND_R - 2, GROUND_R * 2 + 4, GROUND_R * 2 + 4);
      }
    }
  }

  for (let k = 0; k < moving.length; k++) {
    const c = moving[k];
    const x = c % cols;
    const y = (c - x) / cols;
    const near = nearOf(x, y);
    let a: number;
    let r: number;
    if (kind[c] === Kind.Sparkle) {
      a = 0.07 + 0.25 * (still ? 1 : 0.5 + 0.5 * Math.sin(t * 0.002 + phase[c]));
      r = GROUND_R;
    } else {
      const shimmer = still ? 1 : 0.78 + 0.22 * Math.sin(t * 0.0016 + phase[c]);
      if (kind[c] === Kind.Leaf) {
        a = Math.min(1, tone[c] * 1.15) * shimmer;
        r = 0.9 + tone[c] * 2.4;
      } else {
        a = tone[c] * 0.85 * shimmer;
        r = 0.9 + tone[c] * 1.9;
      }
    }
    dot(x, y, colour[c], Math.min(1, a + near * 0.6), r + near * 1.4);
  }

  if (!hasNear) return;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (kind[y * cols + x] !== Kind.Ground) continue;
      const near = nearOf(x, y);
      if (near > 0) dot(x, y, GROUND, Math.min(1, 0.07 + near * 0.6), GROUND_R + near * 1.4);
    }
  }
}
