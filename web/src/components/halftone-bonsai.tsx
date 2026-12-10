"use client";
// A bonsai drawn in glowing dots, for the NU8 hero. Bonsai is NU8's post-quantum
// signature scheme, and Zcash names its pools after trees (Sapling, Orchard, Ironwood).
// The tree is painted once to a small offscreen canvas; every frame samples it on a
// dot grid, so the dots shimmer and brighten near the pointer. Static when the user
// prefers reduced motion, and paused while off screen.
import { useEffect, useRef } from "react";

const CELL = 8; // px between dot centres, in CSS pixels

function rnd(i: number) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Paints the tree into an offscreen canvas sized cols x rows (one pixel per dot). */
function paintTree(cols: number, rows: number, wide: boolean) {
  const c = document.createElement("canvas");
  c.width = cols;
  c.height = rows;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, cols, rows);
  // Place the tree right of centre on wide screens, centred and lower on narrow ones.
  const cx = cols * (wide ? 0.74 : 0.5);
  const base = rows * (wide ? 0.9 : 0.97);
  const s = Math.min(cols * (wide ? 0.4 : 0.95), rows * (wide ? 0.95 : 0.55)) / 100; // the tree is drawn on a 100-unit box
  const P = (x: number, y: number): [number, number] => [cx + x * s, base - y * s];

  // Pot and soil line.
  g.fillStyle = "rgb(150,0,0)"; // red channel = trunk/pot tone
  g.beginPath();
  g.moveTo(...P(-26, 0));
  g.lineTo(...P(26, 0));
  g.lineTo(...P(22, -9));
  g.lineTo(...P(-22, -9));
  g.closePath();
  g.fill();
  g.fillRect(...P(-30, 3), 60 * s, 3 * s);

  // Trunk: a thick S-curve, then branches.
  g.strokeStyle = "rgb(190,0,0)";
  g.lineCap = "round";
  const stroke = (w: number, pts: number[]) => {
    g.lineWidth = w * s;
    g.beginPath();
    g.moveTo(...P(pts[0], pts[1]));
    g.bezierCurveTo(...P(pts[2], pts[3]), ...P(pts[4], pts[5]), ...P(pts[6], pts[7]));
    g.stroke();
  };
  stroke(9, [0, 2, -14, 18, 16, 30, 2, 48]);
  stroke(6, [2, 46, -6, 56, -20, 58, -30, 62]);
  stroke(5, [4, 44, 14, 50, 24, 52, 30, 60]);
  stroke(4, [0, 50, 2, 62, -2, 70, 4, 78]);

  // Foliage pads: soft clouds, brighter on top (green channel = foliage tone).
  const pads: [number, number, number, number][] = [
    [-34, 64, 20, 9],
    [32, 63, 18, 8],
    [4, 82, 22, 10],
    [-12, 74, 12, 6],
    [18, 74, 11, 6],
  ];
  pads.forEach(([x, y, rx, ry], k) => {
    for (let i = 0; i < 26; i++) {
      const a = rnd(k * 50 + i) * Math.PI * 2;
      const r = Math.sqrt(rnd(k * 50 + i + 7));
      const px = x + Math.cos(a) * rx * r * 0.85;
      const py = y + Math.sin(a) * ry * r * 0.8;
      const rad = (4 + rnd(k * 50 + i + 3) * 5) * s;
      const [qx, qy] = P(px, py);
      const grad = g.createRadialGradient(qx, qy - rad * 0.4, 0, qx, qy, rad);
      grad.addColorStop(0, "rgba(0,255,0,0.9)");
      grad.addColorStop(1, "rgba(0,120,0,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(qx, qy, rad, 0, Math.PI * 2);
      g.fill();
    }
  });
  return g.getImageData(0, 0, cols, rows).data;
}

export function HalftoneBonsai({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cols = 0;
    let rows = 0;
    let map: Uint8ClampedArray | null = null;
    let raf = 0;
    let visible = true;
    const pointer = { x: -9999, y: -9999 };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(r.width / CELL);
      rows = Math.ceil(r.height / CELL);
      map = paintTree(cols, rows, r.width >= 900);
    };

    const draw = (t: number) => {
      if (!map) return;
      const w = cols * CELL;
      const h = rows * CELL;
      ctx.clearRect(0, 0, w, h);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = (y * cols + x) * 4;
          const trunk = map[i] / 255;
          const leaf = map[i + 1] / 255;
          const px = x * CELL + CELL / 2;
          const py = y * CELL + CELL / 2;
          const d = Math.hypot(px - pointer.x, py - pointer.y);
          const near = d < 160 ? (1 - d / 160) ** 2 : 0;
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
            r = 0.75;
            col = "243,238,227";
          }
          a = Math.min(1, a + near * 0.6);
          r += near * 1.4;
          if (a < 0.03) continue;
          ctx.fillStyle = `rgba(${col},${a})`;
          ctx.fillRect(px - r, py - r, r * 2, r * 2);
        }
      }
    };

    const loop = (t: number) => {
      if (visible) draw(t);
      raf = requestAnimationFrame(loop);
    };

    resize();
    if (still) draw(0);
    else raf = requestAnimationFrame(loop);

    const ro = new ResizeObserver(() => {
      resize();
      if (still) draw(0);
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
    };
    const onLeave = () => {
      pointer.x = pointer.y = -9999;
    };
    if (!still) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerleave", onLeave);
    }
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={className} style={{ imageRendering: "pixelated" }} />;
}
