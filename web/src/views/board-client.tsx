"use client";

// Interactive parts of the board. The search query is shared through context,
// so the server can render everything else and pass it in only as `children`.
import Link from "next/link";
import { createContext, useContext, useDeferredValue, useState, type ReactNode } from "react";
import { ArrowLeftRight, ArrowRight, BadgeCheck, Ban, Building2, ChevronDown, CircleDashed, Clock, FileSearch, FileText, Lock, Search, Users, X } from "lucide-react";
import { ServiceIcon } from "@/components/service-icon";
import type { AddressType } from "@zecproof/db";
import { ADDRESS_TYPE_HINT, ADDRESS_TYPE_LABEL, ADDRESS_TYPE_TECHNICAL } from "@/lib/labels";
import type { Readiness } from "@/lib/evidence";
import type { ClaimLine } from "@/lib/research";
import { READINESS_VISUAL, type CellView, type IconKey, type Tone } from "@/lib/present";
import { groupTested, type TestedGroup } from "@/lib/board-order";
import { NU8_MAINNET_HEIGHT } from "@/lib/nu8";
import { StatusIcon, StatusLabel, TONE_SOFT, TONE_TEXT } from "@/components/status";

/** The newest published deposit check for a service (board column "Shielded deposit"). */
export interface DepositCellView {
  tone: Tone;
  icon: IconKey;
  label: string;
  /** e.g. "TEX address · about 20 min" */
  detail: string;
  /** Tooltip: tier, wallet and date. */
  title: string;
  /** The deposit was credited. */
  credited: boolean;
}

export interface TestedRowView {
  id: string;
  slug: string;
  name: string;
  kind: string;
  href: string;
  readiness: Readiness;
  cells: Record<AddressType, CellView>;
  deposit?: DepositCellView;
  /** Wallets, hardware wallets and faucets: deposits don't apply (receiving is what withdrawal tests cover). */
  depositNotApplicable?: boolean;
  /** Set when a shielded withdrawal is verified and a deposit from a shielded wallet was credited: what the badge says, in full. */
  bothWays?: string;
  /** One plain sentence, plus when it was last checked. */
  summary: string;
  checked: string;
  /** Mainnet only: which side of NU8 this service's on-chain payments landed on. */
  nu8?: { side: "after" | "before"; block?: number };
}

export interface UntestedRowView {
  id: string;
  slug: string;
  name: string;
  kind: string;
  href: string;
  /** Null when tests can't be created on this network (mainnet, unless enabled). */
  testHref: string | null;
  /** Every source's claim, one line each: the service's own rule, ZecHub listings and community research, never merged. */
  claims: ClaimLine[];
  /** Research says the service dropped ZEC; sorted last. */
  inactive: boolean;
  summary: string;
  checked: string;
}

const QueryContext = createContext<{ query: string; setQuery: (q: string) => void }>({ query: "", setQuery: () => {} });

export function BoardSearchProvider({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState("");
  return <QueryContext.Provider value={{ query, setQuery }}>{children}</QueryContext.Provider>;
}

function useMatcher() {
  const q = useDeferredValue(useContext(QueryContext).query.trim().toLowerCase());
  return { q, matches: (r: { name: string; slug: string; kind: string }) => !q || r.name.toLowerCase().includes(q) || r.slug.includes(q) || r.kind.includes(q) };
}

export function BoardSearch({ placeholder }: { placeholder: string }) {
  const { query, setQuery } = useContext(QueryContext);
  return (
    <div className="relative max-w-xl">
      <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-subtle" />
      <label htmlFor="service-search" className="sr-only">
        Search services
      </label>
      <input
        id="service-search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className="h-12 w-full rounded-xl border border-line-strong bg-surface pl-10 pr-10 text-base shadow-card transition-colors duration-150 placeholder:text-subtle hover:border-muted"
      />
      {query && (
        <button
          type="button"
          onClick={() => setQuery("")}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-subtle transition-colors duration-150 hover:bg-surface-2 hover:text-foreground"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      )}
    </div>
  );
}

const TIER_MARK = {
  verified: { Icon: BadgeCheck, className: "text-ok", name: "On-chain verified" },
  community: { Icon: Users, className: "text-info", name: "Community reported" },
  listing: { Icon: FileText, className: "text-listed", name: "Unverified listing" },
} as const;

function tierText(cell: CellView) {
  if (cell.tier === "none") return "";
  const parts: string[] = [TIER_MARK[cell.tier].name];
  if (cell.source) parts[0] += ` per ${cell.source}`;
  if (cell.pendingReview) parts.push("pending review");
  if (cell.reviewed) parts.push(cell.reviewed.toLowerCase());
  if (cell.dateLabel) parts.push(cell.dateLabel.replace(/^Listing read/, "read").replace(/^Reported/, "reported").replace(/^Verified/, "verified"));
  if (cell.stale) parts.push("stale, older than 30 days");
  return parts.join(" · ");
}

/** Small tier icon; its tooltip (hover or keyboard focus) gives tier, review state and date. */
function TierMark({ cell }: { cell: CellView }) {
  if (cell.tier === "none") return null;
  const { Icon, className } = TIER_MARK[cell.tier];
  const text = tierText(cell);
  return (
    <span className="group/tip relative inline-flex">
      <span
        tabIndex={0}
        role="img"
        aria-label={text}
        className={`grid size-5 place-items-center rounded ${className}`}
      >
        <Icon aria-hidden="true" className="size-3.5" strokeWidth={2.25} />
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full right-0 z-30 mb-2 w-max max-w-[min(20rem,calc(100vw-2rem))] rounded-md bg-btn px-2 py-1 text-[11px] leading-4 text-btn-fg opacity-0 shadow-card transition-opacity duration-150 group-focus-within/tip:opacity-100 group-hover/tip:opacity-100"
      >
        {text}
      </span>
    </span>
  );
}

/** "Not tested yet" as a quiet icon: the word repeated in every cell drowned out the results. */
function Empty({ label }: { label: string }) {
  return (
    <span role="img" aria-label={label} title={label} className="inline-flex text-line-strong">
      <CircleDashed aria-hidden="true" className="size-4" />
    </span>
  );
}

/**
 * Status, tier mark, and a muted date for verified and reported results.
 * The label flows as text so the tier mark stays on the label's last line when a long label wraps.
 */
function Cell({ cell }: { cell: CellView }) {
  if (cell.tier === "none") return <Empty label="Untested" />;
  const dated = cell.tier !== "listing";
  return (
    <div className={`flex items-start gap-2 font-medium ${TONE_TEXT[cell.tone]}`}>
      <span className="flex h-5 shrink-0 items-center">
        <StatusIcon icon={cell.icon} />
      </span>
      <span className="min-w-0">
        {cell.label}
        <span className="ml-2 inline-flex items-center gap-2 align-middle font-normal whitespace-nowrap">
          <TierMark cell={cell} />
          {dated && (
            <span className="inline-flex items-center gap-1.5 text-xs text-subtle tabular-nums">
              <time dateTime={cell.dateIso}>{cell.dateLabel?.replace(/^(Verified|Reported) /, "")}</time>
              {cell.stale && (
                <span className="inline-flex items-center gap-1 text-stale">
                  <Clock aria-hidden="true" className="size-3" /> Stale
                </span>
              )}
            </span>
          )}
        </span>
      </span>
    </div>
  );
}

const COLUMNS: { type: AddressType; label: string; technical: string; hint: string }[] = (
  ["ironwood_ua", "full_ua", "transparent"] as const
).map((type) => ({
  type,
  label: ADDRESS_TYPE_LABEL[type],
  technical: ADDRESS_TYPE_TECHNICAL[type],
  hint: ADDRESS_TYPE_HINT[type],
}));

function DepositCell({ cell, notApplicable }: { cell?: DepositCellView; notApplicable?: boolean }) {
  if (notApplicable)
    return (
      <span className="text-xs text-subtle" title="Deposit checks are for services that take deposits, like exchanges">
        <span aria-hidden="true">n/a</span>
        <span className="sr-only">Not applicable</span>
      </span>
    );
  if (!cell) return <Empty label="Untested" />;
  return (
    <div title={cell.title}>
      <div className="flex items-center gap-2">
        <StatusLabel icon={cell.icon} tone={cell.tone} label={cell.label} />
        <span role="img" aria-label={cell.title} className="grid size-5 place-items-center rounded text-muted">
          <Lock aria-hidden="true" className="size-3.5" />
        </span>
      </div>
      <div className="mt-0.5 text-xs text-subtle">{cell.detail}</div>
    </div>
  );
}

/** Pinned first in its group: a verified shielded withdrawal and a credited deposit from a shielded wallet. */
const NU8_BLOCK = NU8_MAINNET_HEIGHT.toLocaleString("en-US");

/** "After NU8" when a payment landed at or after activation; a muted "Before NU8" otherwise. */
function Nu8Tag({ nu8 }: { nu8: NonNullable<TestedRowView["nu8"]> }) {
  const after = nu8.side === "after";
  const title = after
    ? `Tested after NU8: a payment landed at block ${nu8.block?.toLocaleString("en-US") ?? "after activation"}. NU8 activated at block ${NU8_BLOCK}.`
    : `Every on-chain payment here landed before NU8 activated at block ${NU8_BLOCK}. Not retested yet.`;
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold tracking-wide ${
        after ? "border-ok/40 bg-ok-soft text-ok" : "border-line text-subtle"
      }`}
    >
      {after ? <BadgeCheck aria-hidden="true" className="size-3" /> : <Clock aria-hidden="true" className="size-3" />}
      {after ? "After NU8" : "Before NU8"}
      <span className="sr-only">: {title}</span>
    </span>
  );
}

function BothWays({ title }: { title: string }) {
  return (
    <span
      title={title}
      className="inline-flex items-center gap-1 rounded-full bg-ok-soft px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ok"
    >
      <ArrowLeftRight aria-hidden="true" className="size-3" />
      Both ways
      <span className="sr-only">: {title}</span>
    </span>
  );
}

const checkedShort = (s: string) => s.replace(/^Last checked /, "Checked ").replace(/\.$/, "");

type Group = TestedGroup<TestedRowView>;

function GroupHeading({ g, as: Tag = "div" }: { g: Group; as?: "div" | "span" }) {
  const v = READINESS_VISUAL[g.readiness];
  return (
    <Tag className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-semibold ${TONE_SOFT[v.tone]}`}>
        <StatusIcon icon={v.icon} className="size-4" />
        {v.label}
        <span className="font-normal tabular-nums">· {g.rows.length}</span>
      </span>
      {/* Every row in a group shares this sentence, so it is said once here. */}
      <span className="text-xs font-normal leading-5 text-muted">{g.rows[0].summary}</span>
    </Tag>
  );
}

export function TestedMatrix({ rows, showDeposit = false }: { rows: TestedRowView[]; showDeposit?: boolean }) {
  const { q, matches } = useMatcher();
  const [afterOnly, setAfterOnly] = useState(false);
  const hasUpgrade = rows.some((r) => r.nu8);
  const afterCount = rows.filter((r) => r.nu8?.side === "after").length;
  const shown = rows.filter(matches).filter((r) => !afterOnly || r.nu8?.side === "after");
  const groups = groupTested(shown);
  const span = COLUMNS.length + 1 + (showDeposit ? 1 : 0);

  return (
    <section aria-labelledby="tested-title" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="tested-title" className="scroll-mt-20 text-lg font-semibold tracking-tight">
          Tested <span className="font-normal text-subtle tabular-nums">· {shown.length}</span>
        </h2>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {hasUpgrade && (
            <div role="group" aria-label="Filter by network upgrade" className="inline-flex rounded-lg border border-line bg-surface p-0.5 text-xs">
              {[
                { on: false, label: "All results", n: rows.length },
                { on: true, label: "Tested after NU8", n: afterCount },
              ].map((o) => (
                <button
                  key={o.label}
                  type="button"
                  aria-pressed={afterOnly === o.on}
                  onClick={() => setAfterOnly(o.on)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 font-medium transition-colors duration-150 ${
                    afterOnly === o.on ? "bg-surface-2 text-foreground shadow-card" : "text-muted hover:text-foreground"
                  }`}
                >
                  {o.label} <span className="tabular-nums text-subtle">{o.n}</span>
                </button>
              ))}
            </div>
          )}
          <p className="flex items-center gap-1.5 text-xs text-subtle">
            <CircleDashed aria-hidden="true" className="size-3.5 text-line-strong" /> means not tested yet
          </p>
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="max-w-none rounded-xl border border-dashed border-line-strong px-6 py-8 text-center text-sm text-muted">
          {q ? `No tested service matches “${q}”${afterOnly ? " among results tested after NU8" : ""}.` : afterOnly ? "Nothing has been tested since NU8 yet." : "Nothing has been tested on this board yet."}
        </p>
      ) : (
        <>
          {/* Wide screens: one table, a band per outcome; the header row sticks under the site header. */}
          <table className="hidden w-full border-separate border-spacing-0 rounded-xl border border-line bg-surface text-left text-sm shadow-card lg:table">
            <thead>
              <tr>
                <th scope="col" className="sticky top-14 z-20 w-[24%] rounded-tl-xl border-b border-line bg-surface-2 px-4 py-2 text-xs font-medium text-muted">
                  Service
                </th>
                {COLUMNS.map((c, i) => (
                  <th
                    key={c.type}
                    scope="col"
                    className={`sticky top-14 z-20 border-b border-line bg-surface-2 px-4 py-2 text-xs font-medium text-muted ${i === COLUMNS.length - 1 && !showDeposit ? "rounded-tr-xl" : ""}`}
                  >
                    <span className="block text-foreground" title={c.hint}>
                      {c.label}
                    </span>
                    <span className="mt-0.5 block font-normal text-subtle">{c.technical}</span>
                  </th>
                ))}
                {showDeposit && (
                  <th scope="col" className="sticky top-14 z-20 rounded-tr-xl border-b border-l border-line bg-surface-2 px-4 py-2 text-xs font-medium text-muted">
                    <span className="block text-foreground">Shielded deposit</span>
                    <span className="mt-0.5 block font-normal text-subtle">From a shielded wallet</span>
                  </th>
                )}
              </tr>
            </thead>
            {groups.map((g, gi) => (
              <tbody key={g.readiness}>
                <tr>
                  <th scope="colgroup" colSpan={span} className={`border-b border-line bg-surface px-4 pb-2 font-normal ${gi === 0 ? "pt-3" : "pt-5"}`}>
                    <GroupHeading g={g} as="span" />
                  </th>
                </tr>
                {g.rows.map((r) => (
                  <tr key={r.slug} className="group transition-colors duration-150 hover:bg-surface-2/60">
                    <th scope="row" className="border-b border-line px-4 py-3 align-top font-normal">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <ServiceIcon slug={r.slug} name={r.name} />
                        <Link href={r.href} className="font-medium underline-offset-4 hover:underline">
                          {r.name}
                        </Link>
                        {r.bothWays && <BothWays title={r.bothWays} />}
                        {r.nu8 && <Nu8Tag nu8={r.nu8} />}
                      </div>
                      <div className="mt-0.5 pl-7 text-xs text-subtle">
                        <span className="capitalize">{r.kind}</span> · {checkedShort(r.checked)}
                      </div>
                    </th>
                    {COLUMNS.map((c) => (
                      <td key={c.type} className="border-b border-line px-4 py-3 align-top">
                        <Cell cell={r.cells[c.type]} />
                      </td>
                    ))}
                    {showDeposit && (
                      <td className="border-b border-l border-line px-4 py-3 align-top">
                        <DepositCell cell={r.deposit} notApplicable={r.depositNotApplicable} />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>

          {/* Narrow screens: a heading per outcome, then a compact card per service. */}
          <div className="space-y-6 lg:hidden">
            {groups.map((g) => (
              <div key={g.readiness} className="space-y-3">
                <GroupHeading g={g} />
                <ul className="space-y-3">
                  {g.rows.map((r) => (
                    <li key={r.slug} className={`rounded-xl border bg-surface p-4 shadow-card ${r.bothWays ? "border-ok/40" : "border-line"}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-2">
                          <ServiceIcon slug={r.slug} name={r.name} className="mt-0.5" />
                          <div className="min-w-0">
                            <Link href={r.href} className="font-medium underline-offset-4 hover:underline">
                              {r.name}
                            </Link>
                            <div className="text-xs text-subtle">
                              <span className="capitalize">{r.kind}</span> · {checkedShort(r.checked)}
                            </div>
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          {r.bothWays && <BothWays title={r.bothWays} />}
                          {r.nu8 && <Nu8Tag nu8={r.nu8} />}
                        </div>
                      </div>
                      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-3">
                        {COLUMNS.map((c) => (
                          <div key={c.type} className="min-w-0">
                            <dt className="text-[11px] text-subtle" title={c.hint}>
                              {c.label}
                            </dt>
                            <dd className="mt-0.5 text-sm">
                              <Cell cell={r.cells[c.type]} />
                            </dd>
                          </div>
                        ))}
                        {showDeposit && !r.depositNotApplicable && (
                          <div className="min-w-0">
                            <dt className="text-[11px] text-subtle">Shielded deposit</dt>
                            <dd className="mt-0.5 text-sm">
                              <DepositCell cell={r.deposit} />
                            </dd>
                          </div>
                        )}
                      </dl>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

const KIND_LABEL: Record<string, string> = {
  exchange: "Exchanges",
  wallet: "Wallets",
  swap: "Swaps",
  hardware: "Hardware",
  faucet: "Faucets",
  other: "Other",
};
const FIRST = 9;

export function UntestedList({ rows, note }: { rows: UntestedRowView[]; note?: string }) {
  const { q, matches } = useMatcher();
  const [kind, setKind] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const searched = rows.filter(matches);
  const kinds = [...new Set(rows.map((r) => r.kind))].sort((a, b) => Object.keys(KIND_LABEL).indexOf(a) - Object.keys(KIND_LABEL).indexOf(b));
  const filtered = kind ? searched.filter((r) => r.kind === kind) : searched;
  // A search or a filter already narrows the list, so show every match.
  const capped = !all && !q && !kind && filtered.length > FIRST;
  const shown = capped ? filtered.slice(0, FIRST) : filtered;

  const chip = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-150 ${
      active ? "border-foreground bg-foreground text-background" : "border-line-strong bg-surface text-muted hover:border-muted hover:text-foreground"
    }`;

  return (
    <section aria-labelledby="untested-title" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="untested-title" className="scroll-mt-20 text-lg font-semibold tracking-tight">
          Not yet tested <span className="font-normal text-subtle tabular-nums">· {filtered.length}</span>
        </h2>
        <p className="text-xs text-subtle">{note ?? "Claims, not proof: a test turns them into evidence"}</p>
      </div>
      {kinds.length > 1 && (
        <div role="group" aria-label="Filter by kind" className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={kind === null} onClick={() => setKind(null)} className={chip(kind === null)}>
            All <span className="tabular-nums opacity-90">{searched.length}</span>
          </button>
          {kinds.map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(kind === k ? null : k)} className={chip(kind === k)}>
              {KIND_LABEL[k] ?? k} <span className="tabular-nums opacity-90">{searched.filter((r) => r.kind === k).length}</span>
            </button>
          ))}
        </div>
      )}
      {shown.length === 0 ? (
        <p className="max-w-none rounded-xl border border-dashed border-line-strong px-6 py-8 text-center text-sm text-muted">
          {q ? `No untested service matches “${q}”.` : kind ? "No untested service of this kind." : "Every service on this board has been tested."}
        </p>
      ) : (
        <>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((r) => (
              <li
                key={r.slug}
                className={`flex flex-col rounded-xl border border-line bg-surface p-4 shadow-card transition-colors duration-150 hover:border-line-strong ${r.inactive ? "opacity-70" : ""}`}
              >
                <div className="flex items-center gap-2">
                  <ServiceIcon slug={r.slug} name={r.name} />
                  <Link href={r.href} className="min-w-0 truncate font-medium underline-offset-4 hover:underline">
                    {r.name}
                  </Link>
                  <span className="ml-auto shrink-0 text-xs capitalize text-subtle">{r.kind}</span>
                </div>
                {r.claims.length ? (
                  <ul className="mt-3 space-y-1.5 text-[13px] leading-5">
                    {r.claims.map((c) => {
                      const Icon = c.inactive ? Ban : c.kind === "official" ? Building2 : c.kind === "research" ? FileSearch : FileText;
                      return (
                        <li key={`${c.kind}-${c.source}`} title={c.title} className={`flex items-start gap-2 ${c.inactive ? "text-muted" : c.kind === "official" ? "font-medium text-foreground" : "text-listed"}`}>
                          <Icon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                          <span>
                            {c.label} <span className="font-normal text-subtle">· per {c.source}</span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="mt-3 flex items-center gap-2 text-[13px] text-subtle">
                    <FileText aria-hidden="true" className="size-3.5 shrink-0" />
                    Not in any listing or research
                  </p>
                )}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3 text-xs">
                  <span className="text-subtle">{r.checked.replace(/^Not checked by CanIShield\.\s*/, "").replace(/\.$/, "") || "No source yet"}</span>
                  {r.testHref && (
                    <Link
                      href={r.testHref}
                      className="inline-flex items-center gap-1 font-medium text-accent-ink underline-offset-4 hover:underline"
                    >
                      Help test <ArrowRight aria-hidden="true" className="size-3.5" />
                      <span className="sr-only"> {r.name}</span>
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {capped && (
            <button
              type="button"
              onClick={() => setAll(true)}
              className="mx-auto flex items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 py-2 text-sm font-medium transition-colors duration-150 hover:border-muted"
            >
              Show all {filtered.length} <ChevronDown aria-hidden="true" className="size-4" />
            </button>
          )}
        </>
      )}
    </section>
  );
}
