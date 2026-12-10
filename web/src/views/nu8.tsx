import Link from "next/link";
import { Archive, ArrowDown, ArrowRight, ArrowUpRight, Building2, Clock, Server, Smartphone } from "lucide-react";
import { canCreateTests } from "@/lib/network";
import { NU8_BRANCH_ID, NU8_MAINNET_HEIGHT, NU8_MAINNET_MIN_PROTOCOL, NU8_TESTNET_HEIGHT, SOURCES, formatRemaining, nu8State, type Nu8State } from "@/lib/nu8";
import { getScannerHeartbeat } from "@/lib/queries";

type Source = (typeof SOURCES)[keyof typeof SOURCES];
const fmt = (n: number) => n.toLocaleString("en-US");

function Cite({ sources }: { sources: Source[] }) {
  return (
    <p className="mt-4 text-xs text-subtle">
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

function Action({ href, children }: { href: string; children: React.ReactNode }) {
  const cls = "inline-flex items-center gap-1 text-sm font-medium text-accent-ink underline-offset-4 hover:underline";
  return href.startsWith("/") ? (
    <Link href={href} className={cls}>
      {children} <ArrowRight aria-hidden="true" className="size-4" />
    </Link>
  ) : (
    <a href={href} target="_blank" rel="noreferrer" className={cls}>
      {children} <ArrowUpRight aria-hidden="true" className="size-4" />
    </a>
  );
}

const ROLES = [
  {
    id: "wallet",
    icon: Smartphone,
    title: "I keep ZEC in a wallet app",
    urgent: true,
    body: [
      "Update the app before activation. After a network upgrade, an app that isn't built for it may not be able to send. In our own NU7 test, an older ZKOOL build failed with \"incorrect consensus branch id\" until it was updated.",
      "Some apps will offer a new post-quantum transparent address. Moving funds there is optional. Like any transparent address, its balance and activity are public on the chain.",
    ],
    action: { href: "/", label: "Check your wallet on the board" },
    sources: [SOURCES.zip280, SOURCES.zodl],
  },
  {
    id: "sapling",
    icon: Archive,
    title: "I have ZEC in the Sapling pool (a zs… address)",
    urgent: false,
    body: [
      "From NU8, no new ZEC can enter the Sapling pool. Your Sapling funds stay fully spendable: you can send them to Ironwood, to a transparent address, or to another Sapling address.",
      "NU8 sets no date after which Sapling can't be spent. Moving to Ironwood when it suits you avoids a rush later.",
    ],
    action: { href: SOURCES.zip219.href, label: "Read ZIP 219" },
    sources: [SOURCES.zip219],
  },
  {
    id: "exchange",
    icon: Building2,
    title: "I withdraw ZEC from exchanges",
    urgent: false,
    body: [
      "After NU8, no payment can add ZEC to the Sapling pool. A service that pays shielded withdrawals into Sapling may need to change how it pays, so its shielded withdrawals could change or pause.",
      "Exchanges have to upgrade their nodes too, and some may pause ZEC while they do. Check the board before a large withdrawal.",
    ],
    action: { href: "/", label: "Check a service on the board" },
    sources: [SOURCES.zip219, SOURCES.zip280],
  },
  {
    id: "node",
    icon: Server,
    title: "I run a node, indexer or explorer",
    urgent: true,
    body: [
      `Run a release built for NU8 before activation. On Mainnet, NU8 nodes advertise protocol version ${fmt(NU8_MAINNET_MIN_PROTOCOL)} or higher and disconnect older peers once NU8 is active.`,
      `NU8 adds a new v7 transaction format. v5 and v6 transactions stay valid. The consensus branch ID is ${NU8_BRANCH_ID}.`,
    ],
    action: { href: SOURCES.zip280.href, label: "Read ZIP 280" },
    sources: [SOURCES.zip280],
  },
];

const CHANGES = [
  {
    title: "Post-quantum transparent addresses",
    body: "A new kind of transparent address, signed with Bonsai, a hash-based scheme from the SPHINCS family. It protects funds against quantum attacks on today's signatures. It is still transparent: amounts and activity are public.",
    sources: [SOURCES.zip280, SOURCES.zodl],
  },
  {
    title: "Sapling closes to new deposits",
    body: "Every transaction's Sapling value balance must be zero or more, so value can leave Sapling or move within it, but never enter it. Coinbase can't pay Sapling either.",
    sources: [SOURCES.zip219],
  },
  {
    title: "Ironwood stays",
    body: "The Ironwood shielded pool keeps working after NU8. A fully post-quantum shielded pool is a later upgrade.",
    sources: [SOURCES.zodl, SOURCES.pq],
  },
  {
    title: "A new transaction format",
    body: "NU8 adds v7 transactions. The existing v5 and v6 formats stay valid, and nodes must accept all three.",
    sources: [SOURCES.zip280],
  },
];

function Status({ state, remainingMs }: { state: Nu8State; remainingMs: number | null }) {
  const box = "rounded-2xl border border-line bg-surface p-6";
  if (state.phase === "upcoming") {
    return (
      <div className={box}>
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-ink">Live from our scanner</p>
        <p className="mt-3 text-4xl font-semibold tabular-nums">{fmt(state.blocksLeft)}</p>
        <p className="text-sm text-muted">blocks to NU8 on Mainnet</p>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-subtle">Activation block</dt>
            <dd className="tabular-nums">{fmt(state.height)}</dd>
          </div>
          <div>
            <dt className="text-subtle">Current block</dt>
            <dd className="tabular-nums">{fmt(state.tip)}</dd>
          </div>
        </dl>
        <p className="mt-4 text-sm">
          About <strong>{formatRemaining(remainingMs ?? 0)}</strong> at 25 seconds per block.
        </p>
        <p className="mt-2 text-xs text-subtle">An estimate. The height is what&apos;s fixed; the time depends on how fast blocks arrive.</p>
      </div>
    );
  }
  if (state.phase === "live") {
    return (
      <div className={box}>
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-ink">Live from our scanner</p>
        <p className="mt-3 text-3xl font-semibold">NU8 is live</p>
        <p className="mt-2 text-sm text-muted">
          Activated at block <span className="tabular-nums text-foreground">{fmt(state.height)}</span>, {fmt(state.blocksSince)} blocks ago.
        </p>
      </div>
    );
  }
  return (
    <div className={box}>
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-ink">Mainnet countdown</p>
      <p className="mt-3 text-2xl font-semibold">Height not set yet</p>
      <p className="mt-2 text-sm text-muted">
        ZIP 280 lists the Mainnet activation height as still to be decided. This page starts counting down the moment the network reports one.
      </p>
      {state.phase === "unscheduled" && (
        <p className="mt-4 text-sm">
          Mainnet today: block <span className="tabular-nums">{fmt(state.tip)}</span>.
        </p>
      )}
      <p className="mt-2 text-xs text-subtle">
        Testnet is a separate chain with its own block numbers. NU8 activates there at block{" "}
        <span className="tabular-nums">{fmt(NU8_TESTNET_HEIGHT)}</span>.
      </p>
    </div>
  );
}

/** Reads the scanner's heartbeat. Never throws: a database problem shows "height not set". */
async function readState(): Promise<{ state: Nu8State; remainingMs: number | null }> {
  let state: Nu8State = { phase: "unknown" };
  try {
    const hb = await getScannerHeartbeat("mainnet");
    state = nu8State(hb ? { tip: hb.tip, seenAt: hb.seenAt, upgradeName: hb.upgradeName, upgradeHeight: hb.upgradeHeight } : null, NU8_MAINNET_HEIGHT);
  } catch {
    // fall through with "unknown"
  }
  return { state, remainingMs: state.phase === "upcoming" ? state.etaMs - Date.now() : null };
}

export async function Nu8View() {
  const { state, remainingMs } = await readState();
  const live = state.phase === "live";
  const testHref = canCreateTests("mainnet") ? "/test" : "/testnet/test";

  return (
    <div className="space-y-16">
      <section className="relative isolate grid gap-8 pt-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-center lg:gap-12 lg:pt-16">
        <div aria-hidden="true" className="zp-bleed pointer-events-none -top-10 bottom-0 -z-10">
          <div className="zp-dots absolute inset-0" />
        </div>
        <div className="space-y-8">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-ink">Zcash network upgrade · NU8</p>
            <h1 className="mt-4 text-balance text-4xl font-semibold tracking-tight sm:text-6xl">{live ? "NU8 is live" : "Ready for NU8?"}</h1>
            <p className="mt-6 max-w-[60ch] text-pretty text-lg text-muted">
              NU8 adds post-quantum transparent addresses and stops new ZEC from entering the Sapling pool. Ironwood keeps working. Here is
              what to check, depending on how you hold ZEC.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="#what-to-do"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-6 text-sm font-semibold text-[#18181b] transition-[filter] duration-150 hover:brightness-105"
            >
              What do I need to do? <ArrowDown aria-hidden="true" className="size-4" />
            </a>
            <Link
              href="/"
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-line-strong px-6 text-sm font-medium text-foreground transition-colors duration-150 hover:bg-surface-2"
            >
              Check a service <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
          <p className="text-xs text-subtle">Every claim on this page links to its source. The NU8 ZIPs are still Drafts, so details can change.</p>
        </div>
        <Status state={state} remainingMs={remainingMs} />
      </section>

      <section id="what-to-do" aria-labelledby="what-to-do-title" className="space-y-6">
        <h2 id="what-to-do-title" className="text-2xl font-semibold tracking-tight">
          What do I need to do?
        </h2>
        <ul className="grid gap-4 md:grid-cols-2">
          {ROLES.map((r) => (
            <li key={r.id} id={r.id} className="flex flex-col rounded-2xl border border-line bg-surface p-6">
              <div className="flex items-start justify-between gap-4">
                <span className="grid size-10 place-items-center rounded-xl border border-line bg-surface-2">
                  <r.icon aria-hidden="true" className="size-5 text-accent-ink" />
                </span>
                {r.urgent && !live && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-warn-soft px-2 py-0.5 text-xs font-medium text-warn">
                    <Clock aria-hidden="true" className="size-3.5" /> Before activation
                  </span>
                )}
              </div>
              <h3 className="mt-4 text-lg font-semibold">{r.title}</h3>
              <div className="mt-2 space-y-2 text-sm text-muted">
                {r.body.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
              <div className="mt-auto pt-4">
                <Action href={r.action.href}>{r.action.label}</Action>
                <Cite sources={r.sources} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="changes-title" className="zp-band space-y-6 py-12">
        <h2 id="changes-title" className="text-2xl font-semibold tracking-tight">
          What NU8 changes
        </h2>
        <ol className="grid gap-4 sm:grid-cols-2">
          {CHANGES.map((c, i) => (
            <li key={c.title} className="flex flex-col rounded-2xl border border-line bg-surface p-6">
              <span className="grid size-8 place-items-center rounded-full border border-line-strong font-mono text-xs font-semibold tabular-nums text-accent-ink">
                {i + 1}
              </span>
              <h3 className="mt-4 font-semibold">{c.title}</h3>
              <p className="mt-2 text-sm text-muted">{c.body}</p>
              <div className="mt-auto">
                <Cite sources={c.sources} />
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="retest-title" className="space-y-4">
        <h2 id="retest-title" className="text-2xl font-semibold tracking-tight">
          We retest after activation
        </h2>
        <p className="max-w-[65ch] text-muted">
          Every result on the board was recorded before NU8. Once it activates, we rerun tests on the tested wallets and publish who still
          sends to Ironwood, each with a txid and viewing key anyone can check. You can help by testing the wallet you use.
        </p>
        <Link
          href={testHref}
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-btn px-6 text-sm font-semibold text-btn-fg transition-opacity duration-150 hover:opacity-90"
        >
          Run a test <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </section>

      <section aria-labelledby="sources-title" className="space-y-3 border-t border-line pt-8">
        <h2 id="sources-title" className="text-sm font-semibold">
          Sources
        </h2>
        <ul className="grid gap-2 text-sm sm:grid-cols-2">
          {Object.values(SOURCES).map((s) => (
            <li key={s.href}>
              <a href={s.href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-muted underline-offset-4 hover:text-foreground hover:underline">
                {s.label} <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </a>
            </li>
          ))}
        </ul>
        <p className="text-xs text-subtle">
          Can I Shield is independent and not part of any upgrade team. Read 10 December 2026; if a source and this page disagree, the
          source wins.
        </p>
      </section>
    </div>
  );
}
