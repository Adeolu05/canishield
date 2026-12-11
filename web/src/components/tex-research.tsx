// Cryppit's TEX table on the board. Every row is a source check (code or release
// notes), not a send, so it uses the dashed "someone else's claim" style and never
// the Verified badges, and it sits apart from the tested matrix.
import { ArrowUpRight, FileCode } from "lucide-react";
import { TEX_RESEARCH, TEX_ROWS, type TexResult, type TexRow } from "@/lib/tex-research";

const GROUPS: { result: TexResult; title: string }[] = [
  { result: "pays", title: "Code pays a tex1 address" },
  { result: "partly", title: "Partly, or not confirmed" },
  { result: "refuses", title: "Refuses a tex1 address" },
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

function Row({ r }: { r: TexRow }) {
  return (
    <li className="space-y-1 px-4 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="min-w-0">
          <span className="font-medium">{r.name}</span> <span className="text-xs text-subtle">{r.kind}</span>
        </p>
        <a
          href={r.source.url}
          {...ext}
          className="inline-flex shrink-0 items-center gap-1 text-xs text-muted underline-offset-4 hover:text-foreground hover:underline"
        >
          {r.source.label}
          <span className="sr-only"> for {r.name} (opens GitHub)</span>
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </a>
      </div>
      <details className="text-sm text-muted">
        <summary className="w-fit cursor-pointer text-xs text-subtle hover:text-foreground">Note</summary>
        <p className="mt-1 max-w-[75ch] text-pretty">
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
      <div className="space-y-4 rounded-xl border border-dashed border-line-strong p-2 sm:p-3">
        {GROUPS.map((g) => {
          const rows = TEX_ROWS.filter((r) => r.result === g.result);
          if (rows.length === 0) return null;
          return (
            <div key={g.result}>
              <h3 className="px-4 pt-2 text-sm font-semibold text-listed">
                {g.title} <span className="font-normal text-subtle tabular-nums">· {rows.length}</span>
              </h3>
              <ul className="divide-y divide-line">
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
