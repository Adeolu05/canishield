// Layout for the plain text pages (About, Privacy, Terms): a narrow reading
// column, a section index on wide screens, and the date the page last changed.
import type { ReactNode } from "react";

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
      <nav aria-label="On this page" className="hidden lg:block">
        <ul className="sticky top-24 space-y-2 border-l border-line pl-4 text-sm">
          {sections.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="text-muted transition-colors duration-150 hover:text-foreground">
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="min-w-0 space-y-12">
        {sections.map((s) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-24">
            <h2 id={`${s.id}-title`} className="text-xl font-semibold tracking-tight">
              {s.title}
            </h2>
            <div className="prose-cis mt-3 max-w-[68ch] space-y-3 text-[15px] leading-7 text-muted">{s.body}</div>
          </section>
        ))}
      </div>
    </article>
  );
}
