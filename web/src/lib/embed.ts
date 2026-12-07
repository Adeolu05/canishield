// The "Before you send" card for other sites: one summary, used by the JSON
// endpoint (/api/services/[slug]) and the embeddable card (/embed/[slug]), so
// the two always agree with each other and with the service page.
// Pure, so it can be unit tested. Only fields that are already public on the
// service page go in.
import type { DepositAddressType, DepositResult, OutcomeResult, Report, Test } from "@zecproof/db";
import { READINESS, readinessOf, reportDate, testDate, type Readiness } from "./evidence";
import { DEPOSIT_RESULT_LABEL, DEPOSIT_TO, roundedDuration, roundedMinutes } from "./deposit-core";
import { OUTCOME_RESULT_LABEL } from "./outcome";
import { recordFor, weekLabel, type OutcomeRow } from "./outcome-record";
import type { liveJson } from "./live";

type LiveJson = ReturnType<typeof liveJson>;

export const EMBED_THEMES = ["auto", "light", "dark"] as const;
export type EmbedTheme = (typeof EMBED_THEMES)[number];
/** The ?theme= value, or "auto" (follow the visitor's light/dark setting). */
export const embedTheme = (v: string | null | undefined): EmbedTheme =>
  (EMBED_THEMES as readonly string[]).includes(v ?? "") ? (v as EmbedTheme) : "auto";

/** The deposit-check columns the card needs. */
export type DepositInput = {
  addressType: DepositAddressType;
  result: DepositResult | null;
  blockTime: Date | null;
  creditedAt: Date | null;
};

/** The newest published deposit check with a result, by when the payment landed. */
export function latestDeposit<T extends DepositInput>(deposits: readonly T[]): T | undefined {
  return deposits
    .filter((d) => d.result && d.blockTime)
    .reduce<T | undefined>((best, d) => (!best || d.blockTime!.getTime() > best.blockTime!.getTime() ? d : best), undefined);
}

const SHIELDED_UA = new Set(["ironwood_ua", "full_ua"]);

/** Withdrawal readiness in plain words, for sites that show their own card. */
export type WithdrawalSummary = {
  readiness: Readiness;
  /** "Verified Ironwood", "Transparent only", "Untested", ... */
  label: string;
  /** One sentence on what the label means. */
  meaning: string;
  /** Can you withdraw straight to a shielded wallet? null while untested. */
  shielded: boolean | null;
  /** The day the deciding evidence is from, YYYY-MM-DD (UTC); null while untested. */
  date: string | null;
};

const ymd = (d: Date) => d.toISOString().slice(0, 10);
const newestDate = (ds: Date[]) => (ds.length ? new Date(Math.max(...ds.map((d) => d.getTime()))) : null);

/**
 * The same readiness bucket the board shows, from on-chain tests and community
 * reports only (unverified listings never count), with the date of the
 * evidence that decided it.
 */
export function withdrawalSummary(verified: readonly Test[], visible: readonly Report[]): WithdrawalSummary {
  const readiness = readinessOf([...verified], [...visible]);
  const shieldedPools = new Set(["ironwood", "sapling", "orchard"]);
  let date: Date | null = null;
  if (readiness === "ironwood") date = newestDate(verified.filter((t) => t.receivedPool === "ironwood").map(testDate));
  else if (readiness === "shielded_other") date = newestDate(verified.filter((t) => shieldedPools.has(t.receivedPool ?? "")).map(testDate));
  else if (readiness === "transparent_only" || readiness === "rejected") {
    const rejections = visible.filter(
      (r) => r.tier === "community" && r.outcome === "address_rejected" && r.addressType && SHIELDED_UA.has(r.addressType),
    );
    date = newestDate([...rejections.map(reportDate), ...(readiness === "transparent_only" ? verified.map(testDate) : [])]);
  }
  return {
    readiness,
    label: READINESS[readiness].label,
    meaning: READINESS[readiness].meaning,
    shielded: readiness === "ironwood" || readiness === "shielded_other" ? true : readiness === "untested" ? null : false,
    date: date ? ymd(date) : null,
  };
}

export type EmbedSummary = {
  service: { slug: string; name: string };
  /** Live ZEC deposit/withdrawal status from the exchange's own API (lib/live.ts); null when not read live. */
  live?: LiveJson | null;
  /** The service page, where the full record and the sources are. */
  url: string;
  /** Can you withdraw shielded ZEC from here? Added to canishield-service/1 in Dec 2026; optional for older readers. */
  withdrawal?: WithdrawalSummary;
  /** Where to report an outcome, when reports are open. */
  reportUrl: string | null;
  deposit: {
    result: DepositResult;
    label: string;
    addressType: DepositAddressType;
    /** "a TEX", for "to a TEX deposit address". */
    to: string;
    /** The day the payment landed, YYYY-MM-DD (UTC). */
    date: string;
    /** Minutes to credit, rounded as published; null unless credited. */
    creditMinutes: number | null;
    /** "about 10 min"; null unless credited. */
    credit: string | null;
    ok: boolean;
  } | null;
  outcomes: {
    total: number;
    counts: Partial<Record<OutcomeResult, number>>;
    latest: { result: OutcomeResult; label: string; weekOf: string; week: string } | null;
    /** Reports where the money did not simply arrive. */
    trouble: number;
  };
};

export function embedSummary(input: {
  service: { id: string; slug: string; name: string };
  deposits: readonly DepositInput[];
  outcomes: readonly OutcomeRow[];
  siteUrl: string;
  reportOpen: boolean;
}): EmbedSummary {
  const { service, siteUrl } = input;
  const d = latestDeposit(input.deposits);
  const record = recordFor(input.outcomes);
  const credited = d?.result === "credited" && d.creditedAt && d.blockTime;
  const ms = credited ? d.creditedAt!.getTime() - d.blockTime!.getTime() : 0;
  return {
    service: { slug: service.slug, name: service.name },
    url: `${siteUrl}/services/${encodeURIComponent(service.slug)}`,
    reportUrl: input.reportOpen ? `${siteUrl}/report/outcome?service=${encodeURIComponent(service.id)}` : null,
    deposit: d
      ? {
          result: d.result!,
          label: DEPOSIT_RESULT_LABEL[d.result!],
          addressType: d.addressType,
          to: DEPOSIT_TO[d.addressType],
          date: d.blockTime!.toISOString().slice(0, 10),
          creditMinutes: credited ? roundedMinutes(ms) : null,
          credit: credited ? roundedDuration(ms) : null,
          ok: d.result === "credited",
        }
      : null,
    outcomes: {
      total: record.total,
      counts: record.counts,
      latest: record.latest
        ? {
            result: record.latest.result,
            label: OUTCOME_RESULT_LABEL[record.latest.result].title,
            weekOf: record.latest.weekOf,
            week: weekLabel(record.latest.weekOf),
          }
        : null,
      trouble: record.trouble,
    },
  };
}
