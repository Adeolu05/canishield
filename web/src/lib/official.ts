// What a service says on its own site about which ZEC addresses it can pay.
// A fourth kind of evidence, kept apart from tests, reports and claims made by
// others: it answers "what is their rule?" for a service nobody has tested yet.
// It never fills a matrix cell, never moves readiness and is never called verified.
// Each row was read on its `readAt` day. Reread the page before changing a row.
import type { Service } from "@zecproof/db";
import { isSelfSend } from "./wording";

/**
 * not_shielded: it says shielded addresses are not supported, or lists transparent ones only.
 * shielded: it says it can send to a shielded address.
 */
export type OfficialCan = "not_shielded" | "shielded";

export interface OfficialRule {
  can: OfficialCan;
  /** What the page says, in our words: only what it states, gaps included. */
  detail: string;
  url: string;
  /** The day we read the page (UTC). */
  readAt: string;
  /** The page's own date, when it shows one. */
  pageDate?: string;
}

export const OFFICIAL_RULES: Record<string, OfficialRule> = {
  coinbase: {
    can: "not_shielded",
    detail: "Coinbase sends ZEC to transparent addresses only. It can receive ZEC from transparent and shielded addresses.",
    url: "https://www.coinbase.com/price/zcash",
    readAt: "2026-12-30",
  },
  kraken: {
    can: "not_shielded",
    detail:
      "Kraken withdraws ZEC to addresses that start with t. Addresses that start with zs or zc are not supported. Its page does not mention unified addresses (u1).",
    url: "https://support.kraken.com/articles/360001474826-supported-address-formats-for-cryptocurrency-withdrawal",
    readAt: "2026-12-27",
    pageDate: "2026-12-15",
  },
  robinhood: {
    can: "not_shielded",
    detail:
      "Robinhood withdraws ZEC to transparent addresses that start with t. Shielded and unified addresses are not supported, and neither are ZEC deposits.",
    url: "https://robinhood.com/us/en/support/articles/crypto-transfers/",
    readAt: "2026-12-30",
  },
  trezor: {
    can: "not_shielded",
    detail: "Trezor devices support transparent addresses only. Shielded transactions do not work with Zcash on Trezor.",
    url: "https://trezor.io/coins/wallet/zcash",
    readAt: "2026-12-30",
  },
  exodus: {
    can: "not_shielded",
    detail: "Exodus does not support shielded ZEC addresses. Its page on mining payouts says so.",
    url: "https://www.exodus.com/support/en/articles/8598679-can-i-receive-mining-payouts",
    readAt: "2026-12-30",
    pageDate: "2025-11-19",
  },
  ledger: {
    can: "shielded",
    detail: "Ledger Wallet on desktop can add, send and receive shielded ZEC in the Ironwood pool. It says mobile support is coming.",
    url: "https://www.ledger.com/blog-native-shielded-zcash-support",
    readAt: "2026-12-30",
    pageDate: "2026-09-23",
  },
};

/** The rule for a service, on mainnet only: these pages are about real ZEC. */
export const officialRule = (slug: string, network: "mainnet" | "testnet"): OfficialRule | null =>
  network === "mainnet" && Object.hasOwn(OFFICIAL_RULES, slug) ? OFFICIAL_RULES[slug] : null;

export const officialReadAt = (r: OfficialRule): Date => new Date(`${r.readAt}T00:00:00Z`);

/** "support.kraken.com", for the link that leads to the page. */
export const officialHost = (r: OfficialRule): string => new URL(r.url).hostname.replace(/^www\./, "");

/** One sentence that says whose words these are and answers the question. */
export function officialSentence(r: OfficialRule, name: string): string {
  return r.can === "not_shielded" ? `${name} says it can't send ZEC to shielded addresses.` : `${name} says it can send ZEC to shielded addresses.`;
}

/** The short claim on a board card. */
export const officialLabel = (r: OfficialRule): string => (r.can === "not_shielded" ? "Its own rule: shielded not supported" : "Its own page: shielded supported");

/** The question people type, used as the service page's title. */
export function serviceQuestion(name: string, kind: Service["kind"], network: "mainnet" | "testnet"): string {
  const coin = network === "testnet" ? "TAZ" : "ZEC";
  const q = isSelfSend(kind) ? `Can ${name} send shielded ${coin}?` : `Can ${name} send ${coin} to a shielded address?`;
  return network === "testnet" ? `${q} (testnet)` : q;
}
