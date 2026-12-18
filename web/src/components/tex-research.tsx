// Cryppit's TEX table on the board. Every row is a source check (code or release
// notes), not a send, so it uses the dashed "someone else's claim" style and never
// the Verified badges, and it sits apart from the tested matrix.
import { ArrowUpRight, CircleCheck, CircleHelp, CircleX, FileCode, type LucideIcon } from "lucide-react";
import { TEX_RESEARCH, TEX_ROWS, type TexResult, type TexRow } from "@/lib/tex-research";

// Icons tell the groups apart at a glance; the colour stays the "claim" colour, because nobody sent funds.
const GROUPS: { result: TexResult; title: string; Icon: LucideIcon }[] = [
  { result: "pays", title: "Code pays a tex1 address", Icon: CircleCheck },
  { result: "partly", title: "Partly, or not confirmed", Icon: CircleHelp },
  { result: "refuses", title: "Refuses a tex1 address", Icon: CircleX },
];

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

/** Notes keep their `code` spans from the source file; show them as code. */
function Note({ text }: { text: string }) {
  return (
    <>
      {text.split("`").map((part, i) =>
        i % 2 ? (
          <code key={i} className="font-mono text-[0.95em] text-foreground">
            {part}
          </code>
        ) : (
          part
        ),
      )}
    </>
  );
}

/** A compact tile: name and kind, the source link, and the reader's note one tap away. */
function Row({ r }: { r: TexRow }) {
  return (
    <li className="min-w-0 rounded-lg border border-line bg-surface px-3 py-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 truncate">
          <span className="font-medium">{r.name}</span> <span className="text-xs text-subtle">{r.kind}</span>
        </p>
        <a
          href={r.source.url}
          {...ext}
          className="inline-flex shrink-0 items-center gap-0.5 text-xs text-muted underline-offset-4 hover:text-foreground hover:underline"
        >
          {r.source.label}
          <span className="sr-only"> for {r.name} (opens GitHub)</span>
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </a>
      </div>
      <details className="text-sm text-muted">
        <summary className="-my-1 w-fit cursor-pointer py-1.5 pr-3 text-xs text-subtle hover:text-foreground">Note</summary>
        <p className="mt-1 text-pretty text-[13px] leading-5">
          <Note text={r.note} />
        </p>
      </details>
    </li>
  );
}

export function TexResearch() {
  return (
    <section id="tex-sends" aria-labelledby="tex-title" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="tex-title" className="text-lg font-semibold tracking-tight">
          Can your wallet pay a tex1 address? <span className="font-normal text-subtle tabular-nums">· {TEX_ROWS.length}</span>
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-line-strong bg-listed-soft px-2.5 py-0.5 text-xs font-medium text-listed">
          <FileCode aria-hidden="true" className="size-3.5" />
          {TEX_RESEARCH.label}
        </span>
      </div>
      <p className="max-w-[70ch] text-sm text-muted">
        Some ZEC deposit addresses start with tex1 (a ZIP 320 TEX address), and not every wallet can pay one. Cryppit read each
        wallet&apos;s code or release notes. Nobody sent funds and Can I Shield has not tested these rows, so they are kept apart from
        the results above and never change a service&apos;s readiness.
      </p>
      {/* Counts first, so the answer reads before the detail. */}
      <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {GROUPS.map(({ result, title, Icon }) => (
          <li key={result} className="inline-flex items-center gap-2">
            <Icon aria-hidden="true" className="size-4 text-listed" />
            <span className="text-muted">{title}</span>
            <span className="font-semibold tabular-nums">{TEX_ROWS.filter((r) => r.result === result).length}</span>
          </li>
        ))}
      </ul>
      <div className="space-y-5 rounded-xl border border-dashed border-line-strong bg-listed-soft/40 p-3 sm:p-4">
        {GROUPS.map(({ result, title, Icon }) => {
          const rows = TEX_ROWS.filter((r) => r.result === result);
          if (rows.length === 0) return null;
          return (
            <div key={result} className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-listed">
                <Icon aria-hidden="true" className="size-4" />
                {title} <span className="font-normal text-subtle tabular-nums">· {rows.length}</span>
              </h3>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {rows.map((r) => (
                  <Row key={r.name} r={r} />
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-subtle">
        Research by{" "}
        <a href={TEX_RESEARCH.credit.url} {...ext} className="font-medium text-foreground underline underline-offset-4">
          {TEX_RESEARCH.credit.name}
        </a>{" "}
        (CC BY 4.0). Each row links to the code or release note it was read from, pinned to a commit.{" "}
        <a href={TEX_RESEARCH.fileUrl} {...ext} className="underline underline-offset-4 hover:text-foreground">
          Full table
        </a>
        .
      </p>
    </section>
  );
}
