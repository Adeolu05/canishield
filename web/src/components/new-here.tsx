"use client";

// The welcome for first-time visitors, without a gate: a small chip by the
// headline ("New to Zcash?") that scrolls to a three-panel explainer, and the
// explainer itself, which ends with a button down to the results.
//
// The chip is in the server HTML; a tiny inline script (NEW_HERE_INIT_SCRIPT)
// marks <html data-newhere="seen"> before first paint for anyone who dismissed
// it, and CSS hides it. So it never flashes, never shifts the layout, and the
// server and client render the same thing.
import { ArrowDown, ArrowRight, BadgeCheck, CircleDashed, Eye, ScanSearch, Send, ShieldCheck, X, XCircle } from "lucide-react";

const KEY = "cis-new-here";

export const NEW_HERE_INIT_SCRIPT = `(function(){try{if(localStorage.getItem("${KEY}")==="seen")document.documentElement.setAttribute("data-newhere","seen")}catch(e){}})()`;

function markSeen() {
  try {
    localStorage.setItem(KEY, "seen");
  } catch {
    // storage blocked: the chip just shows again next visit
  }
  document.documentElement.setAttribute("data-newhere", "seen");
}

export function NewHereChip() {
  return (
    <span className="zp-newhere-chip inline-flex items-center rounded-full border border-accent/40 bg-surface text-xs">
      <a
        href="#new-here"
        onClick={markSeen}
        className="inline-flex h-8 items-center gap-1.5 rounded-l-full pl-3 pr-1 font-medium text-foreground transition-colors duration-150 hover:text-accent-ink"
      >
        New to Zcash? <span className="text-muted">30-second explainer</span>
        <ArrowDown aria-hidden="true" className="size-3.5" />
      </a>
      <button
        type="button"
        onClick={markSeen}
        aria-label="Hide the explainer link"
        className="grid size-8 place-items-center rounded-r-full text-subtle transition-colors duration-150 hover:text-foreground"
      >
        <X aria-hidden="true" className="size-3.5" />
      </button>
    </span>
  );
}

const STEPS = [
  { icon: Send, text: "A real withdrawal goes to a fresh, one-time test address." },
  { icon: ScanSearch, text: "Our scanner finds the payment on-chain and sees which pool it landed in." },
  { icon: BadgeCheck, text: "We publish the receipt: transaction id, block and viewing key." },
];

const LEGEND = [
  { tone: "text-ok", icon: ShieldCheck, label: "Sends privately", text: "Withdraw straight to your shielded wallet." },
  { tone: "text-warn", icon: Eye, label: "Public only", text: "It arrives in public view. Shield it in your own wallet after." },
  { tone: "text-bad", icon: XCircle, label: "Refused", text: "The service rejected a shielded address." },
  { tone: "text-subtle", icon: CircleDashed, label: "No shielded proof yet", text: "No shielded withdrawal tested yet. You can help by running a test." },
];

const panel = "rounded-2xl border border-line bg-surface p-6";
const kicker = "font-mono text-[11px] uppercase tracking-[0.18em] text-accent-ink";

export function NewHere({ unit }: { unit: string }) {
  return (
    <section id="new-here" aria-labelledby="new-here-title" className="scroll-mt-20 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className={kicker}>New here?</p>
          <h2 id="new-here-title" className="mt-2 text-2xl font-semibold tracking-tight">
            Can I Shield in 30 seconds
          </h2>
        </div>
        <a
          href="#readiness-title"
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-[#18181b] transition-[filter] duration-150 hover:brightness-105"
        >
          See all results <ArrowDown aria-hidden="true" className="size-4" />
        </a>
      </div>

      <ol className="grid gap-4 lg:grid-cols-3">
        <li className={panel}>
          <p className={kicker}>1 · Why it matters</p>
          <p className="mt-3 text-pretty text-sm leading-6 text-muted">
            {unit} has two kinds of address. <span className="text-foreground">Transparent</span> ones are public, like Bitcoin.{" "}
            <span className="text-foreground">Shielded</span> ones encrypt who paid whom and how much.
          </p>
          <div className="mt-4 space-y-2 text-xs" aria-hidden="true">
            <div className="flex items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 py-2">
              <Eye className="size-4 shrink-0 text-warn" />
              <span className="font-medium text-foreground">Transparent</span>
              <span className="ml-auto whitespace-nowrap font-mono text-subtle">from · to · amount</span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 py-2">
              <ShieldCheck className="size-4 shrink-0 text-ok" />
              <span className="font-medium text-foreground">Shielded</span>
              <span className="ml-auto whitespace-nowrap font-mono tracking-widest text-subtle">•••• · •• · ••••</span>
            </div>
          </div>
          <p className="mt-4 text-pretty text-sm leading-6 text-muted">
            If a service can only pay a transparent address, your withdrawal is public. So we check.
          </p>
        </li>

        <li id="how-it-works" className={`${panel} scroll-mt-20`}>
          <p className={kicker}>2 · How we test</p>
          <ol className="mt-3 space-y-3">
            {STEPS.map((s, i) => (
              <li key={s.text} className="flex gap-3 text-sm leading-6 text-muted">
                <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line-strong font-mono text-xs font-semibold tabular-nums text-accent-ink">
                  {i + 1}
                </span>
                <span>{s.text}</span>
              </li>
            ))}
          </ol>
          <a href="/about#method" className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-accent-ink underline-offset-4 hover:underline">
            The full method <ArrowRight aria-hidden="true" className="size-3.5" />
          </a>
        </li>

        <li className={panel}>
          <p className={kicker}>3 · Reading the results</p>
          <ul className="mt-3 space-y-3">
            {LEGEND.map((l) => (
              <li key={l.label} className="flex gap-3 text-sm leading-6">
                <l.icon aria-hidden="true" className={`mt-1 size-4 shrink-0 ${l.tone}`} />
                <span className="text-muted">
                  <span className="font-medium text-foreground">{l.label}:</span> {l.text}
                </span>
              </li>
            ))}
          </ul>
        </li>
      </ol>
    </section>
  );
}
