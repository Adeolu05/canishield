import Link from "next/link";
import localFont from "next/font/local";
import { ArrowDown, ArrowRight, ArrowUpRight, CircleCheck, CircleDashed, CircleMinus, CircleX, Clock, Eye, KeyRound, Layers, Lock, MessageSquareWarning, ShieldCheck, TriangleAlert } from "lucide-react";
import { ServiceIcon } from "@/components/service-icon";
import { CONTACT } from "@/lib/brand";
import {
  PAUSE_COPY,
  SAPLING_CHECKED,
  SAPLING_SOURCES,
  SAPLING_UNCONFIRMED,
  SAPLING_WALLETS,
  STATUS_META,
  type PausePhase,
  type SaplingStatus,
  type Source,
} from "@/lib/sapling";

// The serif accent the NU8 page uses, so the two guides match.
const serif = localFont({ src: "../../assets/fonts/InstrumentSerif-Italic.ttf", style: "italic", weight: "400", display: "swap" });

const S = SAPLING_SOURCES;

function Cite({ sources, className = "mt-3 text-subtle" }: { sources: readonly Source[]; className?: string }) {
  return (
    <p className={`${className} text-xs`}>
      Source:{" "}
      {sources.map((s, i) => (
        <span key={s.href}>
          {i > 0 && ", "}
          <a href={s.href} target="_blank" rel="noreferrer" className="underline decoration-line-strong underline-offset-4 hover:text-foreground">
            {s.label}
          </a>
        </span>
      ))}
    </p>
  );
}

const TONE: Record<(typeof STATUS_META)[SaplingStatus]["tone"], string> = {
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
  neutral: "bg-surface-2 text-muted",
};

const ICON: Record<SaplingStatus, typeof CircleCheck> = {
  yes: CircleCheck,
  auto: CircleCheck,
  later: Clock,
  no: CircleX,
  none: CircleMinus,
};

function StatusPill({ status }: { status: SaplingStatus }) {
  const meta = STATUS_META[status];
  const Icon = ICON[status];
  return (
    <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[meta.tone]}`}>
      <Icon aria-hidden="true" className="size-3.5" />
      {meta.label}
    </span>
  );
}

/** The hero's picture: Sapling's door only opens outward, Ironwood's both ways. */
function PoolFlow({ phase }: { phase: PausePhase }) {
  return (
    <div className="relative rounded-2xl border border-white/10 bg-[#16140f]/75 p-5 text-[#f3eee3] shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)] backdrop-blur-md sm:p-6">
      <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr] sm:gap-5">
        <div className="rounded-xl border border-[#ff6b7a]/40 bg-[#ff6b7a]/[0.06] p-4">
          <p className="font-mono text-[11px] tracking-wider text-[#ff9aa5]">
            <span className="uppercase">Sapling</span> · zs…
          </p>
          <p className="mt-2 flex items-center gap-1.5 text-sm">
            <Lock aria-hidden="true" className="size-4 text-[#ff6b7a]" /> No new ZEC in
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm">
            {phase === "due" ? (
              <TriangleAlert aria-hidden="true" className="size-4 text-[#f4b728]" />
            ) : (
              <ShieldCheck aria-hidden="true" className="size-4 text-[#3ddc97]" />
            )}{" "}
            {PAUSE_COPY[phase].out}
          </p>
        </div>
        <div className="flex items-center justify-center gap-2 text-[#f4b728] sm:flex-col sm:gap-1">
          <ArrowRight aria-hidden="true" className="size-6 rotate-90 sm:rotate-0" />
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#8f877a]">move out</span>
        </div>
        <div className="rounded-xl border border-[#3ddc97]/40 bg-[#3ddc97]/[0.06] p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#7fe9bb]">Ironwood</p>
          <p className="mt-2 flex items-center gap-1.5 text-sm">
            <ShieldCheck aria-hidden="true" className="size-4 text-[#3ddc97]" /> Shielded
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm">
            <Layers aria-hidden="true" className="size-4 text-[#3ddc97]" /> Quantum-recoverable
          </p>
        </div>
      </div>
      <p className="mt-4 border-t border-white/10 pt-4 text-sm text-[#c9c1b3]">
        NU8 itself set no end date for Sapling. On December 22, ten Zcash teams proposed one: a pause from January 12, 2027, until
        quantum recovery goes live.
      </p>
    </div>
  );
}

const TIPS = [
  {
    icon: Layers,
    title: "Move in smaller steps",
    body: "Every withdrawal from Sapling reveals the amount that leaves it. Moving everything at once, or quickly, can reveal more than moving smaller amounts over time. Just leave enough time to finish before January 12, in case the pause goes ahead.",
    sources: [S.zf, S.zip219, S.pause],
  },
  {
    icon: Eye,
    title: "Ironwood keeps it private. A transparent address doesn't.",
    body: "Some wallets offer to move Sapling funds to a post-quantum transparent address. That protects against future quantum attacks on spending, but the amount and the new balance are public.",
    sources: [S.zodl],
  },
  {
    icon: MessageSquareWarning,
    title: "Stop sharing your zs… address",
    body: "A Sapling address can now only be paid from Sapling funds, so anyone paying from Ironwood or a transparent address can't send to it. Give people a Unified Address from an updated wallet instead.",
    sources: [S.zkool640, S.vizor, S.cakeNotes],
  },
  {
    icon: KeyRound,
    title: "Nobody needs your seed phrase",
    body: "Migration happens inside your own wallet. No real migration asks you to send ZEC to someone else, or to type your seed phrase into a website.",
    sources: [],
  },
];

const RECOVERY = "The plan is to reopen Sapling with a recovery that doesn't rely on today's cryptography.";

/** The proposed pause: what it is, where it stands, and who shouldn't wait. */
function PauseNotice({ phase }: { phase: PausePhase }) {
  const copy = PAUSE_COPY[phase];
  const facts = [
    {
      q: "What is proposed?",
      a: "A network change that stops every Sapling transaction from January 12, 2027: moving out, and moving within Sapling. Ironwood and transparent ZEC aren't part of it.",
    },
    { q: "Is it decided?", a: copy.decided },
    { q: "What if I don't move in time?", a: `Your ZEC isn't lost, but nobody could spend it until Sapling reopens. ${RECOVERY}` },
    {
      q: "Who shouldn't wait?",
      a: "Anyone with keys exported from zcashd, or keys that don't come from a seed phrase they still have. The proposal warns that recovery may not cover those.",
    },
  ];
  return (
    <section id="pause" aria-labelledby="pause-title" className="scroll-mt-20 rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-8">
      <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-warn-soft px-2.5 py-1 text-xs font-semibold text-warn">
        <TriangleAlert aria-hidden="true" className="size-3.5" />
        {copy.badge}
      </span>
      <h2 id="pause-title" className="mt-3 text-balance text-2xl font-semibold tracking-tight">
        Sapling could be paused on January 12
      </h2>
      <dl className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2">
        {facts.map((f) => (
          <div key={f.q}>
            <dt className="font-medium">{f.q}</dt>
            <dd className="mt-1 text-sm text-muted">{f.a}</dd>
          </div>
        ))}
      </dl>
      <Cite sources={[S.pause, S.pausePoll]} className="mt-6 text-subtle" />
    </section>
  );
}

export function SaplingView({ phase }: { phase: PausePhase }) {
  return (
    <div className="space-y-16">
      <section className="relative isolate -mt-8 flex min-h-[600px] flex-col justify-center py-16 text-[#f3eee3] sm:-mt-10 lg:py-20">
        <div aria-hidden="true" className="zp-bleed pointer-events-none inset-y-0 -z-10 overflow-hidden bg-[#0b0a08]">
          <div className="absolute inset-0 bg-[radial-gradient(60%_70%_at_85%_40%,rgba(61,220,151,0.12),transparent_70%),radial-gradient(50%_60%_at_60%_80%,rgba(244,183,40,0.10),transparent_70%)]" />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#0b0a08]" />
        </div>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:items-center lg:gap-16">
          <div className="max-w-2xl space-y-8">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#f4b728]">Zcash · after NU8</p>
              <h1 className="mt-5 text-balance text-5xl font-semibold leading-[1.02] tracking-tight sm:text-7xl">
                Moving out of{" "}
                <span className="italic text-[#f4b728]" style={{ fontFamily: serif.style.fontFamily, fontWeight: 400 }}>
                  Sapling.
                </span>
              </h1>
              <p className="mt-6 max-w-[54ch] text-pretty text-lg text-[#c9c1b3]">
                {PAUSE_COPY[phase].hero}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <a
                href="#wallets"
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#f4b728] px-6 text-sm font-semibold text-[#18181b] transition-[filter] duration-150 hover:brightness-105"
              >
                Can my wallet do it? <ArrowDown aria-hidden="true" className="size-4" />
              </a>
              <a href="#pause" className="inline-flex items-center gap-2 text-sm font-medium text-[#f3eee3] underline-offset-4 hover:underline">
                About the pause <ArrowDown aria-hidden="true" className="size-4" />
              </a>
            </div>
          </div>
          <div>
            <PoolFlow phase={phase} />
            <Cite sources={[S.zip219, S.pause]} className="mt-3 text-[#8f877a] [&_a]:decoration-white/25 [&_a:hover]:text-[#f3eee3]" />
          </div>
        </div>
      </section>

      <PauseNotice phase={phase} />

      <section id="wallets" aria-labelledby="wallets-title" className="scroll-mt-20 space-y-6">
        <div className="max-w-[65ch]">
          <h2 id="wallets-title" className="text-2xl font-semibold tracking-tight">
            Can my wallet move Sapling to Ironwood?
          </h2>
          <p className="mt-2 text-pretty text-muted">
            From each wallet&apos;s own release notes, docs, forum posts or source code, checked {SAPLING_CHECKED} unless a row says
            otherwise. Wallets are updating fast right now, so check your version against the source.
          </p>
        </div>
        <ul className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
          {SAPLING_WALLETS.map((w) => (
            <li
              key={w.slug}
              className="grid gap-3 border-b border-line px-4 py-5 last:border-b-0 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] sm:gap-6 sm:px-6"
            >
              <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-start">
                <span className="flex items-center gap-2 font-semibold">
                  <ServiceIcon slug={w.slug} name={w.name} size={24} />
                  {w.name}
                </span>
                <StatusPill status={w.status} />
              </div>
              <div>
                <p className="font-medium">{w.verdict}</p>
                <p className="mt-1 text-sm text-muted">{w.how}</p>
                {w.evidence && <p className="mt-1 text-sm text-muted">{w.evidence}</p>}
                <Cite sources={w.sources} className="mt-2 text-subtle" />
              </div>
            </li>
          ))}
        </ul>
        <div className="flex gap-3 rounded-2xl border border-dashed border-line-strong p-5">
          <CircleDashed aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-subtle" />
          <div className="text-sm text-muted">
            <p>
              <span className="font-medium text-foreground">Not confirmed yet: {SAPLING_UNCONFIRMED.join(", ")}.</span> We haven&apos;t
              confirmed a Sapling-to-Ironwood path for these from their own docs or release notes yet. That doesn&apos;t mean they
              can&apos;t: check the wallet&apos;s own docs or ask its team.
            </p>
            <p className="mt-2">
              Know something we don&apos;t? Send the source and we&apos;ll add it.{" "}
              <a href={CONTACT.issues} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-accent-ink underline-offset-4 hover:underline">
                Open an issue <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </a>
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="old-title" className="max-w-[65ch] space-y-2">
        <h2 id="old-title" className="text-lg font-semibold">
          Sapling ZEC in an old wallet file or a bare key?
        </h2>
        <p className="text-sm text-muted">
          Check old wallets, old zcashd folders and backups for Sapling ZEC you forgot. Argos, a desktop recovery tool from Sovright, reads
          zcashd wallet.dat files, ZecWallet Lite seeds and wallet files, and standalone Sapling keys, then moves what it finds to an
          address you choose. We haven&apos;t tested it. Get it only from its own site, and never send a wallet file or key to anyone who
          offers to help.
        </p>
        <Cite sources={[S.argos, S.pause]} />
      </section>

      <section aria-labelledby="ledger-title" className="max-w-[65ch] space-y-2">
        <h2 id="ledger-title" className="text-lg font-semibold">
          Sapling ZEC on a Ledger, from the old Zondax app?
        </h2>
        <p className="text-sm text-muted">
          ZKool 6.39 removed the Zondax app because it signs transactions the network no longer accepts. ZKool can still move those funds
          if you restore the device&apos;s seed phrase in a new account with &quot;Zondax Ledger Seed (Sapling)&quot; turned on under
          Advanced Options. The trade-off: the keys are then held by ZKool, on your computer or phone, not by the Ledger.
        </p>
        <Cite sources={[S.zkool639]} />
      </section>

      <section aria-labelledby="tips-title" className="zp-band space-y-6 py-12">
        <h2 id="tips-title" className="text-2xl font-semibold tracking-tight">
          Move it well
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {TIPS.map((t) => (
            <li key={t.title} className="flex flex-col rounded-2xl border border-line bg-surface p-6">
              <span className="grid size-10 place-items-center rounded-xl border border-line bg-surface-2">
                <t.icon aria-hidden="true" className="size-5 text-accent-ink" />
              </span>
              <h3 className="mt-4 font-semibold">{t.title}</h3>
              <p className="mt-2 text-sm text-muted">{t.body}</p>
              {t.sources.length > 0 && (
                <div className="mt-auto">
                  <Cite sources={t.sources} />
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="after-title" className="space-y-4">
        <h2 id="after-title" className="text-2xl font-semibold tracking-tight">
          Moved? Check where it landed.
        </h2>
        <p className="max-w-[65ch] text-muted">
          Once your ZEC is in Ironwood, the board shows which exchanges and wallets can send to you privately, each with an on-chain
          receipt anyone can check.
        </p>
        <div className="flex flex-wrap items-center gap-5">
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-btn px-6 text-sm font-semibold text-btn-fg transition-opacity duration-150 hover:opacity-90"
          >
            Open the board <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
          <Link href="/nu8" className="inline-flex items-center gap-2 text-sm font-medium underline-offset-4 hover:underline">
            What else NU8 changed <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </section>

      <section aria-labelledby="sources-title" className="space-y-3 border-t border-line pt-8">
        <h2 id="sources-title" className="text-sm font-semibold">
          Sources
        </h2>
        <ul className="grid gap-2 text-sm sm:grid-cols-2">
          {Object.values(SAPLING_SOURCES).map((s) => (
            <li key={s.href}>
              <a href={s.href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-muted underline-offset-4 hover:text-foreground hover:underline">
                {s.label} <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </a>
            </li>
          ))}
        </ul>
        <p className="text-xs text-subtle">
          Each row was read at its source on {SAPLING_CHECKED} unless it says otherwise, and cross-checked against the public wallet
          migration census of 19 December, except Nozy, Vizor, Wizard and Zodl&apos;s new tool, which it doesn&apos;t cover. Can I Shield is independent and not part of any wallet team.
          If a source and this page disagree, the source wins.
        </p>
      </section>
    </div>
  );
}
