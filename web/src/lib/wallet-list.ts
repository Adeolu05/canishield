// The lean list for wallet and app integrations: one small file, every service,
// one plain verdict each. Meant to be downloaded whole and filtered on the
// device, so no request ever says which exchange a user is looking at.
// Pure: the route, the developers page and the tests share it.
import type { Pool, Service, Test } from "@zecproof/db";
import type { Cell, Readiness } from "./evidence";
import { upgradeSide } from "./upgrade";

export const WALLET_LIST_FORMAT = "canishield-services/1";

export type Verdict = "private" | "public_only" | "refused" | "no_proof";

export const VERDICT_MEANING: Record<Verdict, string> = {
  private: "A withdrawal was verified on-chain landing in a shielded pool: withdrawing straight to a shielded address worked when tested.",
  public_only: "Withdrawals were verified only to transparent addresses; shielded addresses were refused or paid transparently. Shield it in your own wallet after.",
  refused: "The service rejected a shielded address and no withdrawal has been verified yet.",
  no_proof: "No shielded withdrawal tested yet. Not a claim either way.",
};

const VERDICT_OF: Record<Readiness, Verdict> = {
  ironwood: "private",
  shielded_other: "private",
  transparent_only: "public_only",
  rejected: "refused",
  untested: "no_proof",
};

export interface WalletListItem {
  slug: string;
  name: string;
  kind: string;
  verdict: Verdict;
  /** The best shielded pool a verified withdrawal landed in, or null. */
  pool: Pool | null;
  /** ISO day of the newest on-chain or community evidence, or null. */
  lastChecked: string | null;
  /** True when a verified payment landed at or after NU8's activation block. */
  testedAfterNu8: boolean;
  /** The human page with the receipts. */
  url: string;
}

const POOL_RANK: Pool[] = ["ironwood", "orchard", "sapling", "transparent"];

export function walletListItems(
  rows: { service: Service; cells: Record<string, Cell>; readiness: Readiness }[],
  verified: Test[],
  site: string,
  nu8Height: number,
): WalletListItem[] {
  return rows
    .map(({ service, cells, readiness }) => {
      const own = verified.filter((t) => t.serviceId === service.id);
      const pools = new Set(own.map((t) => t.receivedPool).filter((p): p is Pool => !!p));
      const best = POOL_RANK.find((p) => p !== "transparent" && pools.has(p)) ?? null;
      const dates = Object.values(cells)
        .filter((c) => c.tier === "verified" || c.tier === "community")
        .map((c) => ("date" in c ? c.date : null))
        .filter((d): d is Date => d instanceof Date);
      const latest = dates.length ? new Date(Math.max(...dates.map((d) => d.getTime()))) : null;
      return {
        slug: service.slug,
        name: service.name,
        kind: service.kind,
        verdict: VERDICT_OF[readiness],
        pool: best,
        lastChecked: latest ? latest.toISOString().slice(0, 10) : null,
        testedAfterNu8: upgradeSide(own.map((t) => t.receivedHeight), nu8Height) === "after",
        url: `${site}/services/${service.slug}`,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
}
