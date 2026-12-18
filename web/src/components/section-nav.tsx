"use client";

// "On this page" for the text pages: a side index on wide screens and a sticky
// bar on phones, both marking the section being read.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";
import { activeSection } from "@/lib/active-section";

export interface SectionLink {
  id: string;
  title: string;
}

/** Below this line (px from the top of the window) a section counts as being read. */
const READ_LINE = 140;

function useActiveSection(ids: string[]) {
  const [active, setActive] = useState<string | null>(null);
  // After a click (or a link with #section), keep that section marked while the
  // page scrolls to it: a short last section can't reach the reading line. The
  // mark is released by the first scroll after the page has come to rest, however
  // the reader scrolls (wheel, touch, keys or the scrollbar).
  const chosen = useRef<string | null>(null);
  const settled = useRef(false);
  const idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const settleSoon = useCallback(() => {
    clearTimeout(idle.current);
    idle.current = setTimeout(() => (settled.current = true), 150);
  }, []);

  const choose = useCallback(
    (id: string) => {
      chosen.current = id;
      settled.current = false;
      settleSoon();
    },
    [settleSoon],
  );

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      if (chosen.current) return setActive(chosen.current);
      const tops = ids.map((id) => document.getElementById(id)?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY);
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const i = activeSection(tops, READ_LINE, window.scrollY, maxScroll);
      setActive(i >= 0 ? ids[i] : null);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const onScroll = () => {
      if (chosen.current) {
        if (settled.current) chosen.current = null;
        else settleSoon(); // still travelling to the chosen section
      }
      schedule();
    };
    const fromHash = () => {
      let id = "";
      try {
        id = decodeURIComponent(location.hash.slice(1));
      } catch {
        // A malformed #fragment (e.g. "#%E0") is just not a section.
      }
      if (ids.includes(id)) choose(id);
      schedule();
    };
    fromHash();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", fromHash);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(idle.current);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", fromHash);
    };
  }, [ids, choose, settleSoon]);

  const go = useCallback(
    (id: string) => {
      const target = document.getElementById(id);
      if (!target) return false;
      choose(id);
      setActive(id);
      const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
      history.pushState(null, "", `#${id}`);
      // Move keyboard and screen reader focus to the section's heading, without a second scroll.
      const heading = document.getElementById(`${id}-title`);
      heading?.setAttribute("tabindex", "-1");
      heading?.focus({ preventScroll: true });
      return true;
    },
    [choose],
  );

  return { active, go };
}

/** A plain left click scrolls in place; a click that opens a new tab or window is left alone. */
const plainClick = (e: React.MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);

/** Side index, wide screens. */
export function SectionIndex({ sections }: { sections: SectionLink[] }) {
  const ids = useStableIds(sections);
  const { active, go } = useActiveSection(ids);
  return (
    <nav aria-label="On this page" className="hidden lg:block">
      <div className="sticky top-24">
        <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-subtle">On this page</p>
        <ul className="space-y-1 border-l border-line text-sm">
          {sections.map((s) => {
            const on = s.id === active;
            return (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  onClick={(e) => plainClick(e) && go(s.id) && e.preventDefault()}
                  aria-current={on ? "location" : undefined}
                  className={`-ml-px block border-l-2 py-1 pl-4 leading-snug transition-colors duration-150 ${
                    on ? "border-accent font-medium text-foreground" : "border-transparent text-muted hover:border-line-strong hover:text-foreground"
                  }`}
                >
                  {s.title}
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}

/** Sticky bar under the site header, phones and tablets: the section being read, tap for the rest. */
export function SectionBar({ sections }: { sections: SectionLink[] }) {
  const ids = useStableIds(sections);
  const { active, go } = useActiveSection(ids);
  const details = useRef<HTMLDetailsElement>(null);
  const index = Math.max(0, sections.findIndex((s) => s.id === active));
  const current = sections[index];
  const close = () => details.current?.removeAttribute("open");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && details.current?.open) {
        close();
        details.current.querySelector("summary")?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (details.current?.open && !details.current.contains(e.target as Node)) close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, []);

  if (!current) return null;
  return (
    <nav aria-label="On this page" className="sticky top-14 z-30 -mx-4 border-b border-line bg-background/90 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/75 sm:-mx-6 sm:px-6 lg:hidden">
      <details ref={details} className="group">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 py-2 text-sm [&::-webkit-details-marker]:hidden">
          <span className="font-mono text-[11px] tabular-nums text-subtle">
            {index + 1}/{sections.length}
          </span>
          <span className="min-w-0 flex-1 truncate font-medium">{current.title}</span>
          <span className="sr-only">, show all sections</span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted transition-transform duration-150 group-open:rotate-180" />
        </summary>
        {/* Floats over the page, so opening it never moves the text being read. */}
        <ul className="absolute inset-x-0 top-full max-h-[60svh] space-y-0.5 overflow-y-auto border-b border-line bg-background px-2 py-2 text-sm shadow-lg sm:px-4">
          {sections.map((s, i) => {
            const on = s.id === current.id;
            return (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  onClick={(e) => {
                    if (!plainClick(e)) return;
                    details.current?.removeAttribute("open");
                    if (go(s.id)) e.preventDefault();
                  }}
                  aria-current={on ? "location" : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-lg px-2 ${on ? "bg-surface-2 font-medium text-foreground" : "text-muted hover:bg-surface-2 hover:text-foreground"}`}
                >
                  <span className="w-5 font-mono text-[11px] tabular-nums text-subtle">{i + 1}</span>
                  {s.title}
                </a>
              </li>
            );
          })}
        </ul>
      </details>
      {/* Reading progress through the sections. */}
      <div aria-hidden="true" className="absolute inset-x-0 -bottom-px h-0.5">
        <div className="h-full bg-accent transition-[width] duration-300 ease-out" style={{ width: `${((index + 1) / sections.length) * 100}%` }} />
      </div>
    </nav>
  );
}

/** The same id list across renders, so the scroll listener isn't rebuilt each time. */
function useStableIds(sections: SectionLink[]) {
  const key = sections.map((s) => s.id).join("|");
  return useMemo(() => key.split("|"), [key]);
}

/** The "#" beside a section heading: copies a link to that section and says so. */
export function HeadingLink({ id, title }: { id: string; title: string }) {
  const [note, setNote] = useState<string | null>(null);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function onClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!plainClick(e)) return;
    e.preventDefault();
    history.replaceState(null, "", `#${id}`);
    let copied = false;
    try {
      await navigator.clipboard.writeText(`${location.origin}${location.pathname}#${id}`);
      copied = true;
    } catch {
      // Clipboard blocked: the link is still in the address bar.
    }
    setNote(copied ? "Link to this section copied" : "Link is in the address bar");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNote(null), 2000);
  }

  return (
    <>
      <a
        href={`#${id}`}
        onClick={onClick}
        aria-label={`Copy a link to ${title}`}
        className="text-base font-normal text-subtle opacity-0 transition-opacity duration-150 hover:text-accent-ink focus-visible:opacity-100 group-hover:opacity-100"
      >
        #
      </a>
      {/* Outside the heading, so the message never becomes part of its name. */}
      {mounted &&
        createPortal(
          <>
            <span role="status" aria-live="polite" className="sr-only">
              {note ?? ""}
            </span>
            {note && (
              <span
                aria-hidden="true"
                className="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background shadow-lg"
              >
                {note}
              </span>
            )}
          </>,
          document.body,
        )}
    </>
  );
}
