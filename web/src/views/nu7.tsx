import Link from "next/link";
import { Archive, ArrowDown, ArrowRight, ArrowUpRight, Building2, Clock, Server, ShieldCheck, Smartphone, Wallet } from "lucide-react";
import { ActivationRecord, ChainStrip, Nu7Countdown, Nu7Provider, Nu7Stopwatch } from "@/components/nu7-live";
import { Nu7Share } from "@/components/nu7-share";
import { StatusLabel } from "@/components/status";
import { canCreateTests } from "@/lib/network";
import { NU7_HEIGHT, NU7_PLANNED_DATE, SOURCES, nu7State } from "@/lib/nu7";
import { READINESS_VISUAL, cellView, strongestTier } from "@/lib/present";
import { getBoard } from "@/lib/queries";
import { getNu7Snapshot } from "@/lib/nu7-data";
import { SITE_URL } from "@/lib/site";

type Source = (typeof SOURCES)[keyof typeof SOURCES];
const H = NU7_HEIGHT.toLocaleString("en-US");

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

function ExternalAction({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 text-sm font-medium text-accent-ink underline-offset-4 hover:underline"
    >
      {children} <ArrowUpRight aria-hidden="true" className="size-4" />
    </a>
  );
}

function InternalAction({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-sm font-medium text-accent-ink underline-offset-4 hover:underline">
      {children} <ArrowRight aria-hidden="true" className="size-4" />
    </Link>
  );
}

const ROLES = [
  {
    id: "wallet",
    icon: Smartphone,
    title: "I keep ZEC in a wallet app",
    urgent: true,
    body: [
      "Update the app before activation. The upgrade team expects NU7 not to affect wallets in any significant way, but each app still has to ship a version built for NU7, and one that hasn't may not be able to send after activation.",
      "An independent check found several apps and hardware wallets still waiting on an NU7 update a week before activation.",
    ],
    liveBody: [
      "Make sure the app you use has an NU7 version installed. The upgrade team expected NU7 not to affect wallets in any significant way, but an app not built for it may not be able to send.",
    ],
    action: <ExternalAction href={SOURCES.readiness.href}>Check your wallet on the NU7 readiness tracker</ExternalAction>,
    note: "An independent list: every line links to the issue, pull request or code it is based on.",
    sources: [SOURCES.timeline, SOURCES.readiness],
  },
  {
    id: "sprout",
    icon: Archive,
    title: "I have old Sprout funds (a zc… address)",
    urgent: true,
    body: [
      `Move them out before block ${H}. NU7 disables v4 transactions, the only kind that can spend Sprout, so Sprout funds left behind can't be spent normally after activation.`,
      "An old zcashd wallet.dat can hold Sprout funds you have forgotten about. Check it now.",
    ],
    liveBody: [
      "NU7 disabled v4 transactions, the only kind that can spend Sprout, so Sprout funds can no longer be spent normally.",
      "Any recovery would need a separate mechanism that doesn't exist today. Follow the forum thread for news.",
    ],
    action: <ExternalAction href={SOURCES.sprout.href}>Read the recovery thread</ExternalAction>,
    sources: [SOURCES.timeline, SOURCES.zebra],
  },
  {
    id: "exchange",
    icon: Building2,
    title: "I withdraw ZEC from exchanges",
    urgent: false,
    body: [
      "Exchanges and custodial wallets have to upgrade too, and some may pause ZEC deposits and withdrawals while they do.",
      "Before you withdraw, check whether the service can pay a shielded address at all. After NU7, blocks come every 25 seconds, so a withdrawal should reach the chain sooner.",
    ],
    action: <InternalAction href="/">Check a service on the board</InternalAction>,
    sources: [SOURCES.zebra],
  },
  {
    id: "node",
    icon: Server,
    title: "I run a node, indexer or explorer",
    urgent: true,
    body: [
      `Upgrade before block ${H}: Zebra 7.0.0 or later. After activation, NU7 nodes disconnect older peers, and nodes that haven't upgraded follow a different chain.`,
      "Zebra 7.0.0 migrates its database on first start, and a downgrade means a full resync, so back up first. Indexers and explorers may need changes too.",
    ],
    liveBody: [
      "Nodes that haven't upgraded to Zebra 7.0.0 or later are following a different chain. Upgrade now.",
      "Zebra 7.0.0 migrates its database on first start, and a downgrade means a full resync, so back up first. Indexers and explorers may need changes too.",
    ],
    action: <ExternalAction href={SOURCES.zebra.href}>Zebra 7.0.0 release notes</ExternalAction>,
    sources: [SOURCES.zebra, SOURCES.timeline],
  },
];

const CHANGES = [
  {
    title: "Blocks every 25 seconds",
    body: "Down from 75, so the first confirmation comes about three times sooner. Daily issuance stays the same: block rewards are divided by three and the remaining halving intervals are tripled.",
    sources: [SOURCES.zip218, SOURCES.zebra],
  },
  {
    title: "Sprout is frozen",
    body: "v4 transactions are disabled and no new Sprout JoinSplits are allowed, so funds still in Sprout can no longer be spent normally.",
    sources: [SOURCES.timeline, SOURCES.zebra],
  },
  {
    title: "Part of every fee is set aside",
    body: "60% of each block's transaction fees go into a reserve and miners keep 40%. From block 8,939,664, blocks start reissuing a small, predictable part of that reserve on top of the normal reward.",
    sources: [SOURCES.zip235, SOURCES.zip237, SOURCES.zip259, SOURCES.zebra],
  },
  {
    title: "More shielded capacity, lighter sync",
    body: "With 25-second blocks and new per-block limits on Orchard, Ironwood and Sapling activity, Orchard capacity goes from 2.9 to 6.6 transactions per second, and the worst-case spam a light wallet has to download falls by about 37%.",
    sources: [SOURCES.zip218, SOURCES.zebra],
  },
  {
    title: "What stays the same",
    body: "The four-year halving schedule and the 21 million ZEC supply cap. NU7 also adds no new transaction format; it switches off the old v4 one.",
    sources: [SOURCES.zebra, SOURCES.timeline],
  },
];

async function testedServices() {
  try {
    const { rows } = await getBoard("mainnet");
    const now = new Date();
    return rows
      .map(({ service, cells, readiness }) => {
        const views = [cellView(cells.ironwood_ua, now), cellView(cells.full_ua, now), cellView(cells.transparent, now)];
        const tier = strongestTier(views);
        const dates = views.filter((v) => (v.tier === "verified" || v.tier === "community") && v.dateIso).map((v) => v.dateIso!);
        const latest = dates.sort().at(-1);
        // On a tie, the on-chain result names the date ("Verified Oct 2", not "Reported Oct 2").
        const at = views.filter((v) => v.dateIso === latest);
        return { service, readiness, tier, latest, label: (at.find((v) => v.tier === "verified") ?? at[0])?.dateLabel };
      })
      .filter((r) => r.tier === "verified" || r.tier === "community");
  } catch {
    return null; // the board couldn't be read, as opposed to "nothing tested yet"
  }
}

export async function Nu7View() {
  // getNu7Snapshot never throws: on a database problem the page falls back to the planned date.
  const [snapshot, tested] = await Promise.all([getNu7Snapshot(), testedServices()]);
  const testHref = canCreateTests("mainnet") ? "/test" : "/testnet/test";
  const live = nu7State(snapshot.tip, null).phase === "live";

  return (
    <Nu7Provider initial={snapshot}>
      <div className="space-y-16">
        {/* NU7 is history now: point people at the current upgrade first. */}
        <Link
          href="/nu8"
          className="group relative z-10 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-accent/40 bg-surface px-4 py-3 text-sm transition-colors duration-150 hover:border-accent"
        >
          <span className="inline-flex h-6 items-center rounded-full bg-surface-2 px-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">Archive</span>
          <span className="min-w-0 flex-1 text-muted">
            This page covers NU7. <span className="font-medium text-foreground">NU8 is the current upgrade</span>, with results tested after it.
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-accent-ink">
            Go to NU8 <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-150 group-hover:translate-x-0.5" />
          </span>
        </Link>
        <section className="relative isolate grid gap-8 pt-8 lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-center lg:gap-12 lg:pt-16">
          <div aria-hidden="true" className="zp-bleed pointer-events-none -top-10 bottom-0 -z-10">
            <div className="zp-dots absolute inset-0" />
            <div className="zp-hero-glow absolute inset-0 hidden lg:block" />
          </div>
          <div className="space-y-8">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-ink">Zcash network upgrade · NU7</p>
              <h1 className="mt-4 text-balance text-4xl font-semibold tracking-tight sm:text-6xl">{live ? "NU7 is live" : "Ready for NU7?"}</h1>
              <p className="mt-6 max-w-[60ch] text-pretty text-lg text-muted">
                {live ? (
                  <>
                    Zcash&apos;s NU7 upgrade activated at block <span className="tabular-nums text-foreground">{H}</span>. Blocks now come
                    every 25 seconds and old Sprout funds can no longer be spent normally. Here is what changed and what to check, depending on
                    how you hold ZEC.
                  </>
                ) : (
                  <>
                    Zcash&apos;s next network upgrade activates at block <span className="tabular-nums text-foreground">{H}</span>, planned
                    for around {NU7_PLANNED_DATE}, which falls on the night of 5 to 6 November depending on your time zone. Blocks get three times faster and old Sprout funds can no longer be spent normally. Here is
                    what to check, depending on how you hold ZEC.
                  </>
                )}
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
            <p className="text-xs text-subtle">Every claim on this page links to its source.</p>
          </div>
          <Nu7Countdown />
        </section>

        <ChainStrip />

        <Nu7Stopwatch />

        <ActivationRecord />

        <section id="what-to-do" aria-labelledby="what-to-do-title" className="space-y-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-ink">{live ? `Since block ${H}` : `Before block ${H}`}</p>
            <h2 id="what-to-do-title" className="mt-2 text-2xl font-semibold tracking-tight">
              What do I need to do?
            </h2>
          </div>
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
                  {((live && "liveBody" in r && r.liveBody) || r.body).map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
                <div className="mt-auto pt-4">
                  {r.action}
                  {r.note && <p className="mt-1 text-xs text-subtle">{r.note}</p>}
                  <Cite sources={r.sources} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="changes-title" className="zp-band space-y-6 py-12">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-ink">In plain words</p>
            <h2 id="changes-title" className="mt-2 text-2xl font-semibold tracking-tight">
              What NU7 changes
            </h2>
          </div>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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

        <Nu7Share siteUrl={SITE_URL} />

        <section aria-labelledby="board-title" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="space-y-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-ink">Can I Shield and NU7</p>
            <h2 id="board-title" className="text-2xl font-semibold tracking-tight">
              Before you withdraw after the upgrade
            </h2>
            <p className="text-muted">
              {live
                ? "These services have been tested on mainnet. NU7 is now live: results dated before activation were recorded before the upgrade, so check the date on each one while we retest."
                : "These services have been tested on mainnet. Every result here was recorded before NU7, and we plan to retest them after activation. Until then, treat them as the last known behaviour."}
            </p>
            {tested === null ? (
              <p className="max-w-none rounded-2xl border border-dashed border-line-strong p-6 text-sm text-muted">The board couldn&apos;t be loaded right now.</p>
            ) : tested.length > 0 ? (
              <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
                {tested.map(({ service, readiness, label }) => {
                  const v = READINESS_VISUAL[readiness];
                  return (
                    <li key={service.id}>
                      <Link
                        href={`/services/${service.slug}`}
                        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 transition-colors duration-150 hover:bg-surface-2"
                      >
                        <span className="font-medium">{service.name}</span>
                        <span className="flex items-center gap-4 text-sm">
                          <StatusLabel icon={v.icon} tone={v.tone} label={v.label} />
                          {label && <span className="text-xs text-subtle">{label}</span>}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="max-w-none rounded-2xl border border-dashed border-line-strong p-6 text-sm text-muted">No service has been tested on mainnet yet.</p>
            )}
            <InternalAction href="/">See the full board</InternalAction>
          </div>
          <aside aria-label="What the board shows" className="space-y-4">
            {[
              { icon: ShieldCheck, title: "Shielded or not", body: "Which pool a service's withdrawal actually landed in, with a txid and a viewing key anyone can check." },
              { icon: Clock, title: "Time to chain", body: "How long a tested withdrawal took to reach a block. With 25-second blocks, we expect this to drop." },
              { icon: Wallet, title: "Deposits, next", body: "We are adding deposit checks, so you can also see whether a service credits a deposit sent the way you send it." },
            ].map((f) => (
              <div key={f.title} className="rounded-2xl border border-line bg-surface p-4">
                <p className="inline-flex items-center gap-2 font-semibold">
                  <f.icon aria-hidden="true" className="size-4 text-accent-ink" /> {f.title}
                </p>
                <p className="mt-1 text-sm text-muted">{f.body}</p>
              </div>
            ))}
            <Link
              href={testHref}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-btn px-6 text-sm font-semibold text-btn-fg transition-opacity duration-150 hover:opacity-90"
            >
              Help retest: run a test <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </aside>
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
            Can I Shield is independent and not part of any upgrade team. Read 29 October 2026; if a source and this page disagree, the
            source wins.
          </p>
        </section>
      </div>
    </Nu7Provider>
  );
}
