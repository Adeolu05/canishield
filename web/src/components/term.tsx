"use client";

// A Zcash word with a dotted underline. Tap or click it (or focus it and press
// Enter) for a one-line plain meaning; Escape or a tap elsewhere closes it.
// Experts can read straight past it; newcomers get unstuck without leaving the page.
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { GLOSSARY, type GlossaryKey } from "@/lib/glossary";

export function Term({ k, children }: { k: GlossaryKey; children?: ReactNode }) {
  const entry = GLOSSARY[k];
  const [open, setOpen] = useState(false);
  const [shift, setShift] = useState(0);
  const wrap = useRef<HTMLSpanElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    // Keep the bubble inside the viewport on narrow screens.
    const el = bubble.current;
    if (el) {
      const r = el.getBoundingClientRect();
      const margin = 12;
      if (r.right > window.innerWidth - margin) setShift(window.innerWidth - margin - r.right);
      else if (r.left < margin) setShift(margin - r.left);
    }
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span ref={wrap} className="relative inline">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          setShift(0);
          setOpen((v) => !v);
        }}
        className="cursor-help rounded-sm text-inherit [letter-spacing:inherit] [text-transform:inherit] underline decoration-dotted decoration-from-font underline-offset-[3px] transition-colors duration-150 hover:decoration-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {children ?? entry.term}
      </button>
      {open && (
        <span
          ref={bubble}
          id={id}
          role="note"
          style={{ transform: `translateX(${shift}px)` }}
          className="absolute left-0 top-full z-50 mt-2 block w-[min(18rem,calc(100vw-1.5rem))] rounded-xl border border-line-strong bg-surface p-3 text-left text-xs font-normal normal-case leading-5 tracking-normal text-muted shadow-card"
        >
          <span className="block font-semibold text-foreground">{entry.term}</span>
          <span className="mt-1 block">{entry.meaning}</span>
        </span>
      )}
    </span>
  );
}
