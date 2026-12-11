"use client";
// A bonsai drawn in glowing dots, for the NU8 hero. Bonsai is NU8's post-quantum
// signature scheme, and Zcash names its pools after trees (Sapling, Orchard, Ironwood).
// The tree is painted once to a small offscreen canvas and sorted into a dot field
// (lib/halftone.ts). The still ground grid is painted once per resize; each frame
// copies it and draws only the dots that move, so the dots shimmer and brighten near
// the pointer. Static when the user prefers reduced motion; the loop stops while off screen.
import { useEffect, useRef } from "react";
import { CELL, buildField, drawFrame, paintGround, rnd, type Field } from "@/lib/halftone";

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
  // the tree is drawn on a 100-unit box; on narrow screens it is capped to fit the space kept under the card
  const s = (wide ? Math.min(cols * 0.4, rows * 0.95) : Math.min(cols * 0.95, rows * 0.55, 60)) / 100;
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

/** Where the tree moves from beside the text to below it; matches the hero's lg breakpoint. */
const WIDE = 1024;

export function HalftoneBonsai({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const layer = document.createElement("canvas");
    let field: Field | null = null;
    let dpr = 1;
    let raf = 0;
    let visible = true;
    const pointer = { x: -9999, y: -9999 };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = layer.width = Math.round(r.width * dpr);
      canvas.height = layer.height = Math.round(r.height * dpr);
      const cols = Math.ceil(r.width / CELL);
      const rows = Math.ceil(r.height / CELL);
      field = buildField(paintTree(cols, rows, r.width >= WIDE), cols, rows);
      const g = layer.getContext("2d");
      if (!g) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintGround(g, field);
    };

    const draw = (t: number) => {
      if (!field) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(layer, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFrame(ctx, field, t, pointer, still);
    };

    const loop = (t: number) => {
      raf = 0;
      if (!visible) return;
      draw(t);
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (!still && visible && !raf) raf = requestAnimationFrame(loop);
    };

    resize();
    if (still) draw(0);
    else start();

    const ro = new ResizeObserver(() => {
      resize();
      if (still) draw(0);
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      start();
    });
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
