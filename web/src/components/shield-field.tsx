"use client";

// The homepage's living background: a field of small gold dots that slowly
// breathes, with soft rings pulsing out from the proof card. Near a mouse
// pointer the dots brighten and lean away, like a shield answering.
//
// Built to stay out of the way:
// - 2D canvas, about 30 frames a second, square dots batched by brightness
// - pauses when scrolled out of view or when the tab is hidden
// - one still frame for "reduce motion", and no pointer effect on touch screens
// - decoration only: hidden from screen readers, never takes pointer events
import { useEffect, useRef } from "react";

const FRAME_MS = 1000 / 30;
const LEVELS = 8; // brightness buckets, so each frame is 8 fills, not thousands

export function ShieldField({ anchorId }: { anchorId: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
    let width = 0;
    let height = 0;
    let gap = 18;
    let color = "#f4b728";
    let strength = 1;
    let center = { x: 0, y: 0 };
    let pointer: { x: number; y: number } | null = null;
    let raf = 0;
    let last = 0;
    let visible = true;
    const start = performance.now();

    const darkScheme = matchMedia("(prefers-color-scheme: dark)");
    const readTheme = () => {
      // A saved choice sits on <html data-theme>; otherwise follow the system.
      const saved = document.documentElement.dataset.theme;
      const dark = saved ? saved === "dark" : darkScheme.matches;
      // Light mode: a deeper gold at lower strength, so it never muddies text.
      color = dark ? "#f4b728" : "#a16207";
      strength = dark ? 1 : 0.7;
    };

    const measure = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gap = width < 640 ? 22 : 18;
      const label = document.getElementById(anchorId);
      const anchor = label?.closest("aside") ?? label;
      if (anchor) {
        const a = anchor.getBoundingClientRect();
        center = { x: a.left + a.width / 2 - rect.left, y: a.top + a.height / 2 - rect.top };
      } else {
        center = { x: width * 0.75, y: height * 0.4 };
      }
    };

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = color;
      const buckets: number[][] = Array.from({ length: LEVELS }, () => []);
      const maxR = Math.hypot(Math.max(center.x, width - center.x), Math.max(center.y, height - center.y));
      const ringPeriod = 6; // seconds between rings
      const ringSpeed = maxR / ringPeriod;

      for (let y = gap / 2; y < height; y += gap) {
        for (let x = gap / 2; x < width; x += gap) {
          // Slow drifting texture: overlapping waves, roughly 0..1.
          const n =
            0.5 +
            0.25 * Math.sin(x * 0.011 + t * 0.35) * Math.cos(y * 0.014 - t * 0.28) +
            0.25 * Math.sin((x + y) * 0.006 + t * 0.22);
          let level = 0.1 + n * n * 0.75;

          // Rings pulsing out from the proof card, fading with distance.
          const d = Math.hypot(x - center.x, y - center.y);
          for (let k = 0; k < 2; k++) {
            const r = ((t + k * (ringPeriod / 2)) % ringPeriod) * ringSpeed;
            const band = Math.abs(d - r);
            if (band < 30) level += (1 - band / 30) * 0.8 * (1 - d / maxR);
          }

          let dx = 0;
          let dy = 0;
          if (pointer) {
            const px = x - pointer.x;
            const py = y - pointer.y;
            const pd = Math.hypot(px, py);
            if (pd < 130) {
              const f = 1 - pd / 130;
              level += f * 0.9;
              dx = (px / (pd || 1)) * f * 7;
              dy = (py / (pd || 1)) * f * 7;
            }
          }

          level = Math.min(1, level * strength);
          const b = Math.min(LEVELS - 1, Math.floor(level * LEVELS));
          if (b > 0) buckets[b].push(x + dx, y + dy);
        }
      }

      for (let b = 1; b < LEVELS; b++) {
        const pts = buckets[b];
        if (!pts.length) continue;
        const v = b / (LEVELS - 1);
        ctx.globalAlpha = 0.08 + v * 0.62;
        const s = 1.2 + v * 1.4;
        for (let i = 0; i < pts.length; i += 2) ctx.fillRect(pts[i] - s / 2, pts[i + 1] - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < FRAME_MS) return;
      last = now;
      draw(now);
    };

    const run = () => {
      cancelAnimationFrame(raf);
      if (reduce.matches) {
        draw(start + 2000); // one still frame
        return;
      }
      if (visible && !document.hidden) raf = requestAnimationFrame(loop);
    };

    readTheme();
    measure();
    // Start once the browser is idle after load, so the field never competes
    // with the page becoming interactive (it is decoration, not content).
    let started = false;
    const begin = () => {
      if (started) return;
      started = true;
      measure();
      run();
    };
    const hasIdle = "requestIdleCallback" in window; // missing in older Safari
    const idleTimer = hasIdle ? window.requestIdleCallback(begin, { timeout: 2500 }) : window.setTimeout(begin, 1200);

    const ro = new ResizeObserver(() => {
      measure();
      if (started && reduce.matches) run();
    });
    ro.observe(canvas);
    const anchorEl = document.getElementById(anchorId)?.closest("aside");
    if (anchorEl) ro.observe(anchorEl);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (started) run();
    });
    io.observe(canvas);
    const themeWatch = new MutationObserver(() => {
      readTheme();
      if (started && reduce.matches) run();
    });
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const onScheme = () => {
      readTheme();
      if (started && reduce.matches) run();
    };
    darkScheme.addEventListener("change", onScheme);

    const onMove = (e: PointerEvent) => {
      if (!finePointer.matches) return;
      const rect = canvas.getBoundingClientRect();
      pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const onLeave = () => {
      pointer = null;
    };
    const onVisibility = () => started && run();
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisibility);
    const onReduce = () => started && run();
    reduce.addEventListener("change", onReduce);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      themeWatch.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      reduce.removeEventListener("change", onReduce);
      if (hasIdle) window.cancelIdleCallback(idleTimer);
      else window.clearTimeout(idleTimer);
      darkScheme.removeEventListener("change", onScheme);
    };
  }, [anchorId]);

  return <canvas ref={ref} aria-hidden="true" className="zp-field pointer-events-none absolute inset-0 block size-full" />;
}
