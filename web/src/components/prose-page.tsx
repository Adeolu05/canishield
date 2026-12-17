// Layout for the plain text pages (About, Privacy, Terms): a narrow reading
// column, an "On this page" index that marks the section being read (side
// index on wide screens, sticky bar on phones), and the date the page last changed.
import type { ReactNode } from "react";
import { SectionBar, SectionIndex } from "./section-nav";

export interface ProseSection {
  id: string;
  title: string;
  body: ReactNode;
}

export function ProsePage({
  eyebrow,
  title,
  intro,
  updated,
  sections,
}: {
  eyebrow: string;
  title: string;
  intro: ReactNode;
  /** ISO day, e.g. "2026-12-17". */
  updated: string;
  sections: ProseSection[];
}) {
  const links = sections.map(({ id, title }) => ({ id, title }));
  const [y, m, d] = updated.split("-").map(Number);
  const updatedLabel = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
  return (
    <article className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-16">
      <header className="lg:col-span-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-ink">{eyebrow}</p>
        <h1 className="mt-3 text-balance text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
        <div className="mt-4 max-w-[60ch] text-pretty text-lg leading-7 text-muted">{intro}</div>
        <p className="mt-4 text-xs text-subtle">
          Last updated <time dateTime={updated}>{updatedLabel}</time>
        </p>
      </header>
      <SectionIndex sections={links} />
      <div className="min-w-0 space-y-12">
        <SectionBar sections={links} />
        {sections.map((s) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-32 lg:scroll-mt-24">
            <h2 id={`${s.id}-title`} className="group flex items-baseline gap-2 text-xl font-semibold tracking-tight outline-none">
              {s.title}
              <a
                href={`#${s.id}`}
                aria-label={`Link to ${s.title}`}
                className="text-base font-normal text-subtle opacity-0 transition-opacity duration-150 hover:text-accent-ink focus-visible:opacity-100 group-hover:opacity-100"
              >
                #
              </a>
            </h2>
            <div className="prose-cis mt-3 max-w-[68ch] space-y-3 text-[15px] leading-7 text-muted">{s.body}</div>
          </section>
        ))}
      </div>
    </article>
  );
}
