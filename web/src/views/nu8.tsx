import Link from "next/link";
import localFont from "next/font/local";
import { Archive, ArrowDown, ArrowRight, ArrowUpRight, BadgeCheck, Building2, Clock, Eye, Server, Share2, ShieldCheck, Smartphone } from "lucide-react";
import { canCreateTests } from "@/lib/network";
import { NU8_BRANCH_ID, NU8_MAINNET_HEIGHT, NU8_MAINNET_MIN_PROTOCOL, NU8_TESTNET_HEIGHT, SOURCES, SPACING_S, formatRemaining, nu8CardKey, nu8ShareText, READINESS_BOARD, type Nu8State } from "@/lib/nu8";
import { readNu8 } from "@/lib/nu8-data";
import { getBoard } from "@/lib/queries";
import { retestsAfter, type RetestRow } from "@/lib/upgrade";
import { POOL_LABEL } from "@/lib/labels";
import { ServiceIcon } from "@/components/service-icon";
import { SAPLING_SOURCES } from "@/lib/sapling";
import { SITE_URL } from "@/lib/site";
import { HalftoneBonsai } from "@/components/halftone-bonsai";
import { LocalTime } from "@/components/local-time";
import { Nu8Share } from "@/components/nu8-share";

// The serif accent from the share cards, so the page and its card match.
const serif = localFont({ src: "../../assets/fonts/InstrumentSerif-Italic.ttf", style: "italic", weight: "400", display: "swap" });

type Source = (typeof SOURCES)[keyof typeof SOURCES] | typeof SAPLING_SOURCES.pause;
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

const Code = ({ children }: { children: React.ReactNode }) => <code className="font-mono text-[0.95em] text-foreground">{children}</code>;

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

type Role = {
  id: string;
  icon: typeof Smartphone;
  title: string;
  urgent: boolean;
  body: React.ReactNode[];
  /** Left out where the only link would repeat the source below it. */
  action?: { href: string; label: string };
  sources: Source[];
};

const ROLES: Role[] = [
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
      "From NU8, no new ZEC can enter the Sapling pool. NU8 itself doesn't stop you spending what's already there: you can send it to Ironwood, to a transparent address, or to another Sapling address.",
      "That may change. A proposal would pause every Sapling transaction from January 12, 2027. If you plan to move to Ironwood, do it before then. The Sapling guide has where the proposal stands.",
    ],
    action: { href: "/sapling", label: "Which wallets can move it" },
    sources: [SOURCES.zip219, SAPLING_SOURCES.pause],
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
      <>
        Run a release built for NU8 before activation. On Mainnet, NU8 nodes advertise protocol version <Code>{NU8_MAINNET_MIN_PROTOCOL}</Code> or higher
        and disconnect older peers once NU8 is active.
      </>,
      <>
        NU8 adds a new v7 transaction format. v5 and v6 transactions stay valid. The consensus branch ID is <Code>{NU8_BRANCH_ID}</Code>.
      </>,
    ],
    sources: [SOURCES.zip280],
  },
];

const CHANGES = [
  {
    title: "Post-quantum transparent addresses",
    tag: "NEW",
    color: "#f4b728",
    body: "A new kind of transparent address, signed with Bonsai, a hash-based scheme from the SPHINCS family. It protects funds against quantum attacks on today's signatures. It is still transparent: amounts and activity are public.",
    sources: [SOURCES.zip280, SOURCES.zodl],
  },
  {
    title: "Sapling closes to new deposits",
    tag: "CLOSING",
    color: "#ff6b7a",
    body: "Every transaction's Sapling value balance must be zero or more, so value can leave Sapling or move within it, but never enter it. Coinbase can't pay Sapling either.",
    sources: [SOURCES.zip219],
  },
  {
    title: "Ironwood stays",
    tag: "STAYS",
    color: "#3ddc97",
    body: "The Ironwood shielded pool keeps working after NU8. A fully post-quantum shielded pool is a later upgrade.",
    sources: [SOURCES.zip280, SOURCES.zodl],
  },
  {
    title: "A new transaction format",
    tag: "FORMAT",
    color: "#a5b4fc",
    body: "NU8 adds v7 transactions. The existing v5 and v6 formats stay valid, and nodes must accept all three.",
    sources: [SOURCES.zip280],
  },
];

/** The hero's glass card: always dark, over the dot-matrix bonsai. */
function Status({ state, remainingMs, testnet, testnetRemainingMs }: Readings) {
  const badge =
    state.phase === "live"
      ? { text: "Live", cls: "bg-[#3ddc97] text-[#0b0a08]" }
      : state.phase === "upcoming"
        ? { text: "Counting down", cls: "bg-[#f4b728] text-[#0b0a08]" }
        : { text: "Height set", cls: "border border-[#f4b728]/60 text-[#f4b728]" };
  return (
    <div className="relative max-w-xl rounded-2xl border border-white/10 bg-[#16140f]/75 p-5 text-[#f3eee3] shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)] backdrop-blur-md sm:p-6">
      <div className="flex items-center gap-3">
        <span className={`rounded-full px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider ${badge.cls}`}>{badge.text}</span>
        <span className="font-mono text-xs text-[#8f877a]">#mainnet</span>
      </div>
      {state.phase === "upcoming" ? (
        <>
          <p className="mt-4 text-5xl font-semibold tabular-nums tracking-tight text-[#f4b728]">{fmt(state.blocksLeft)}</p>
          <p className="mt-1 text-lg">blocks to NU8</p>
          <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-white/10 pt-4 text-sm">
            <div>
              <dt className="text-[#8f877a]">Activation block</dt>
              <dd className="mt-1 font-mono tabular-nums">{fmt(state.height)}</dd>
            </div>
            <div>
              <dt className="text-[#8f877a]">Current block</dt>
              <dd className="mt-1 font-mono tabular-nums">{fmt(state.tip)}</dd>
            </div>
          </dl>
          <p className="mt-5 text-sm">
            About <strong>{formatRemaining(remainingMs ?? 0)}</strong> at {SPACING_S} seconds per block, around{" "}
            <strong>
              <LocalTime ms={state.etaMs} />
            </strong>
            .
          </p>
          <p className="mt-2 text-xs text-[#8f877a]">An estimate. The height is what&apos;s fixed; the time depends on how fast blocks arrive.</p>
        </>
      ) : state.phase === "live" ? (
        <>
          <p className="mt-4 text-4xl font-semibold tracking-tight text-[#3ddc97]">NU8 is live</p>
          <p className="mt-3 text-sm text-[#c9c1b3]">
            Activated at block <span className="font-mono tabular-nums text-[#f3eee3]">{fmt(state.height)}</span>, {fmt(state.blocksSince)} blocks ago.
          </p>
        </>
      ) : (
        <>
          <p className="mt-4 text-5xl font-semibold tabular-nums tracking-tight text-[#f4b728]">{fmt(NU8_MAINNET_HEIGHT)}</p>
          <p className="mt-1 text-lg">Mainnet activation block</p>
          <p className="mt-3 text-sm text-[#c9c1b3]">
            ZIP 280 sets this height. The countdown shows here once we can read the current Mainnet block again.
          </p>
          <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-white/10 pt-4 text-sm">
            {state.phase === "unscheduled" && (
              <div>
                <dt className="text-[#8f877a]">Mainnet today</dt>
                <dd className="mt-1 font-mono tabular-nums">block {fmt(state.tip)}</dd>
              </div>
            )}
            <div>
              <dt className="text-[#8f877a]">Testnet (its own chain)</dt>
              <dd className="mt-1 font-mono tabular-nums">block {fmt(testnet.phase === "upcoming" || testnet.phase === "live" ? testnet.height : NU8_TESTNET_HEIGHT)}</dd>
              {testnet.phase === "upcoming" && (
                <dd className="mt-1 text-xs text-[#c9c1b3]">
                  {fmt(testnet.blocksLeft)} blocks to go, about {formatRemaining(testnetRemainingMs ?? 0)}
                </dd>
              )}
              {testnet.phase === "live" && <dd className="mt-1 text-xs text-[#3ddc97]">Live, {fmt(testnet.blocksSince)} blocks ago</dd>}
            </div>
          </dl>
        </>
      )}
    </div>
  );
}

type Readings = { state: Nu8State; remainingMs: number | null; testnet: Nu8State; testnetRemainingMs: number | null };

async function readState(): Promise<Readings> {
  const [state, testnet] = await Promise.all([readNu8("mainnet", NU8_MAINNET_HEIGHT), readNu8("testnet", NU8_TESTNET_HEIGHT)]);
  const now = Date.now();
  const left = (s: Nu8State) => (s.phase === "upcoming" ? s.etaMs - now : null);
  return { state, remainingMs: left(state), testnet, testnetRemainingMs: left(testnet) };
}

/** Mainnet services with a verified payment at or after NU8, in the order they landed. Null if the board can't be read. */
async function readRetests(): Promise<RetestRow[] | null> {
  try {
    const { rows, verified } = await getBoard("mainnet");
    const services = new Map(rows.map((r) => [r.service.id, { name: r.service.name, slug: r.service.slug }]));
    return retestsAfter(verified, services, NU8_MAINNET_HEIGHT);
  } catch {
    return null;
  }
}

const shortHash = (h: string) => `${h.slice(0, 8)}…${h.slice(-6)}`;

/** After activation: every service tested on the new network, each with its block and receipt. */
function AfterNu8({ retests, testHref }: { retests: RetestRow[] | null; testHref: string }) {
  const shielded = retests?.filter((r) => r.pool !== "transparent").length ?? 0;
  const ironwood = retests?.filter((r) => r.pool === "ironwood").length ?? 0;
  const n = retests?.length ?? 0;
  const lead =
    n === 0
      ? "No payment has been verified since activation yet. The first retest will appear here with its block and receipt."
      : ironwood === n
        ? `${n} ${n === 1 ? "service has" : "services have"} been tested since activation. ${n === 1 ? "It" : n === 2 ? "Both" : "All " + n} sent ZEC to Ironwood.`
        : `${n} ${n === 1 ? "service has" : "services have"} been tested since activation. ${shielded} sent shielded ZEC, ${ironwood} of them to Ironwood.`;
  return (
    <section id="after-nu8" aria-labelledby="after-nu8-title" className="scroll-mt-20 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-[60ch]">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-ink">Tested after NU8</p>
          <h2 id="after-nu8-title" className="mt-2 text-2xl font-semibold tracking-tight">
            Still shielded after the upgrade?
          </h2>
          <p className="mt-2 text-pretty text-muted">
            {retests === null ? "The results couldn't be loaded right now." : lead} Every payment below landed at or after block{" "}
            <span className="tabular-nums">{fmt(NU8_MAINNET_HEIGHT)}</span>, so it was made under the new rules.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={testHref}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-[#18181b] transition-[filter] duration-150 hover:brightness-105"
          >
            Test your wallet <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
          <Link href="/#tested-title" className="inline-flex h-11 items-center gap-1 px-2 text-sm font-medium text-accent-ink underline-offset-4 hover:underline">
            Full board <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </div>
      {retests && retests.length > 0 && (
        <ol className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
          {retests.map((r) => {
            const shieldedPool = r.pool !== "transparent";
            return (
              <li key={r.serviceId} className="border-b border-line last:border-b-0">
                <Link
                  href={`/services/${r.slug}`}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors duration-150 hover:bg-surface-2 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:px-6"
                >
                  <span className="flex min-w-0 items-center gap-2 font-medium">
                    <ServiceIcon slug={r.slug} name={r.name} />
                    <span className="truncate">{r.name}</span>
                  </span>
                  <span className={`flex items-center gap-1.5 text-sm font-medium ${shieldedPool ? "text-ok" : "text-warn"} sm:order-none`}>
                    {shieldedPool ? <ShieldCheck aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
                    {POOL_LABEL[r.pool]}
                  </span>
                  <span className="text-xs text-subtle sm:text-sm">
                    Block <span className="font-mono tabular-nums text-foreground">{fmt(r.height)}</span>
                    <span className="ml-2 text-subtle max-sm:hidden">+{fmt(r.height - NU8_MAINNET_HEIGHT)} after</span>
                  </span>
                  <span className="flex items-center justify-end gap-1.5 text-xs text-subtle">
                    <BadgeCheck aria-hidden="true" className="size-3.5 text-ok" />
                    <span className="font-mono">{shortHash(r.txid)}</span>
                    <ArrowRight aria-hidden="true" className="size-3.5" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export async function Nu8View() {
  const [readings, retests] = await Promise.all([readState(), readRetests()]);
  const { state } = readings;
  const live = state.phase === "live";
  const testHref = canCreateTests("mainnet") ? "/test" : "/testnet/test";

  return (
    <div className="space-y-16">
      <section className="relative isolate -mt-8 flex min-h-[680px] flex-col justify-center py-16 text-[#f3eee3] max-lg:pb-[min(88vw,500px)] sm:-mt-10 lg:py-20">
        <div aria-hidden="true" className="zp-bleed pointer-events-none inset-y-0 -z-10 overflow-hidden bg-[#0b0a08]">
          <HalftoneBonsai className="absolute inset-0 size-full" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#0b0a08_0%,rgba(11,10,8,0.8)_38%,rgba(11,10,8,0)_62%)] max-lg:bg-[linear-gradient(180deg,rgba(11,10,8,0.95)_0%,rgba(11,10,8,0.75)_45%,rgba(11,10,8,0)_75%)]" />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#0b0a08]" />
        </div>
        <div className="max-w-2xl space-y-8">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#f4b728]">Zcash network upgrade · NU8</p>
            <h1 className="mt-5 text-balance text-5xl font-semibold leading-[1.02] tracking-tight sm:text-7xl">
              {live ? (
                <>
                  NU8 is <span className="italic text-[#f4b728]" style={{ fontFamily: serif.style.fontFamily, fontWeight: 400 }}>live.</span>
                </>
              ) : (
                <>
                  Ready for <span className="italic text-[#f4b728]" style={{ fontFamily: serif.style.fontFamily, fontWeight: 400 }}>NU8?</span>
                </>
              )}
            </h1>
            <p className="mt-6 max-w-[52ch] text-pretty text-lg text-[#c9c1b3]">
              Post-quantum transparent addresses arrive, and the Sapling pool closes to new ZEC. Ironwood keeps working. Here is what to
              check, depending on how you hold ZEC.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href="#what-to-do"
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#f4b728] px-6 text-sm font-semibold text-[#18181b] transition-[filter] duration-150 hover:brightness-105"
            >
              What do I need to do? <ArrowDown aria-hidden="true" className="size-4" />
            </a>
            <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-[#f3eee3] underline-offset-4 hover:underline">
              Check a service <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <a href="#share" className="inline-flex items-center gap-2 text-sm font-medium text-[#f3eee3] underline-offset-4 hover:underline">
              Share the countdown <Share2 aria-hidden="true" className="size-4" />
            </a>
          </div>
          <Status {...readings} />
          <p className="text-xs text-[#8f877a]">Every claim on this page links to its source. The NU8 ZIPs are still Drafts, so details can change.</p>
        </div>
      </section>

      {live && <AfterNu8 retests={retests} testHref={testHref} />}

      <section id="what-to-do" aria-labelledby="what-to-do-title" className="space-y-6">
        <h2 id="what-to-do-title" className="text-2xl font-semibold tracking-tight">
          What do I need to do?
        </h2>
        {!live && (
          <p className="text-sm text-muted">
            <span className="font-medium text-foreground">Before activation:</span>{" "}
            <a
              href={READINESS_BOARD.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-accent-ink underline-offset-4 hover:underline"
            >
              {READINESS_BOARD.label} <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </a>{" "}
            tracks which Zcash projects already know NU8. It is source-checked, not real sends.
          </p>
        )}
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
                {r.body.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
              <div className="mt-auto pt-4">
                {r.action && <Action href={r.action.href}>{r.action.label}</Action>}
                <Cite sources={r.sources} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <Nu8Share siteUrl={SITE_URL} cardKey={nu8CardKey(state)} text={nu8ShareText(state, readings.remainingMs)} />

      <section aria-labelledby="changes-title" className="zp-band space-y-6 py-12">
        <h2 id="changes-title" className="text-2xl font-semibold tracking-tight">
          What NU8 changes
        </h2>
        <ol className="grid gap-4 sm:grid-cols-2">
          {CHANGES.map((c) => (
            <li key={c.title} className="flex flex-col rounded-2xl border border-line bg-surface p-6" style={{ borderTop: `3px solid ${c.color}` }}>
              <span className="w-fit rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-[#0b0a08]" style={{ background: c.color }}>
                {c.tag}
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

      {!live && (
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
      )}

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
