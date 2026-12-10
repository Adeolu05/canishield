// Primary + fallback lightwalletd/Zaino endpoints.
import zcash from "@ledgerhq/zcash-utils";
import { ENDPOINT_TIMEOUT_MS } from "./config";
import { connect, getLightdInfo } from "./lightwalletd";

export interface Endpoint {
  url: string;
  client: ReturnType<typeof connect>;
}

export interface HealthyEndpoint extends Endpoint {
  tip: number;
  /** The next network upgrade this endpoint has scheduled, if any. */
  upgrade: PendingUpgrade | null;
}

export interface PendingUpgrade {
  name: string;
  height: number;
}

const PG_INT_MAX = 2_147_483_647;

/** Reads the pending upgrade from GetLightdInfo. Anything missing, zero or malformed means none scheduled. */
export function pendingUpgrade(info: { upgradeName?: string; upgradeHeight?: string | number }): PendingUpgrade | null {
  const name = (info.upgradeName ?? "").trim();
  const height = Number(info.upgradeHeight ?? 0);
  // upgrade_height is a Postgres integer: a larger value would fail the whole heartbeat write.
  if (!name || !Number.isSafeInteger(height) || height <= 0 || height > PG_INT_MAX) return null;
  return { name: name.slice(0, 32), height };
}

/** An endpoint answered but is on the wrong chain. Always fatal. */
export class WrongChainError extends Error {}

const withTimeout = <T>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms))]);

export function openEndpoints(urls: string[]): Endpoint[] {
  if (urls.length === 0) throw new Error("No lightwalletd endpoints configured.");
  return urls.map((url) => ({ url, client: connect(url) }));
}

/**
 * Returns the first endpoint that answers and reports `chainName`. An endpoint
 * on the wrong chain is a hard error, not a reason to fall through.
 */
export async function pickEndpoint(endpoints: Endpoint[], chainName: "main" | "test"): Promise<HealthyEndpoint> {
  const failures: string[] = [];
  for (const ep of endpoints) {
    let info;
    try {
      info = await withTimeout(getLightdInfo(ep.client), ENDPOINT_TIMEOUT_MS);
    } catch (err) {
      failures.push(`${ep.url}: ${err instanceof Error ? err.message : err}`);
      continue;
    }
    if (info.chainName !== chainName) {
      throw new WrongChainError(`Endpoint ${ep.url} reports chain "${info.chainName}", not "${chainName}". Refusing to run.`);
    }
    try {
      const tip = await withTimeout(zcash.getChainTip(ep.url), ENDPOINT_TIMEOUT_MS);
      return { ...ep, tip, upgrade: pendingUpgrade(info) };
    } catch (err) {
      failures.push(`${ep.url}: ${err instanceof Error ? err.message : err}`);
    }
  }
  throw new Error(`No endpoint available:\n  ${failures.join("\n  ")}`);
}

export const closeEndpoints = (endpoints: Endpoint[]) => endpoints.forEach((ep) => ep.client.close());
