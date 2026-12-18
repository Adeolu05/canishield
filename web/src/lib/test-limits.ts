// How many tests may start, and by whom. Pure, so it can be unit tested.
//
// Mainnet keys are made offline in fixed batches and every test uses one up for
// good, paid or not. On Nov 25, 2026 repeat clicks used up a whole batch; the
// per-browser cookie in open-tests-core stops that, but not fresh browsers,
// private windows or a script. These limits do, per visitor and for everyone.
import { isIP } from "node:net";
import type { NetworkId } from "./network";

export interface TestLimits {
  /** Tests one visitor may start in the last hour. */
  visitorPerHour: number;
  /** Tests one visitor may start in the last 24 hours. */
  visitorPerDay: number;
  /** Tests everyone together may start in the last hour. */
  allPerHour: number;
}

// Enough for one person to check every address type at several services in a
// sitting (the NU8 retests were 5 in about 90 minutes), and no more.
export const TEST_LIMITS: Record<NetworkId, TestLimits> = {
  mainnet: { visitorPerHour: 6, visitorPerDay: 12, allPerHour: 20 },
  // Testnet keys are derived, not drawn from a pool; this only keeps the scanner's load sane.
  testnet: { visitorPerHour: 10, visitorPerDay: 30, allPerHour: 60 },
};

export interface StartCounts {
  /** Tests still waiting for an address (mainnet only; 0 elsewhere). */
  waiting: number;
  /** Unused pool keys (mainnet only; Infinity where keys are derived). */
  available: number;
  allLastHour: number;
  /** null when visitors can't be told apart (no address, no secret). */
  visitorLastHour: number | null;
  visitorLastDay: number | null;
}

export type StartVerdict = "ok" | "pool" | "visitor" | "everyone";

/** Whether a new test may start. The pool comes first: it is the hard limit. */
export function startVerdict(limits: TestLimits, c: StartCounts): StartVerdict {
  if (c.waiting >= c.available) return "pool";
  if (c.visitorLastHour !== null && c.visitorLastHour >= limits.visitorPerHour) return "visitor";
  if (c.visitorLastDay !== null && c.visitorLastDay >= limits.visitorPerDay) return "visitor";
  if (c.allLastHour >= limits.allPerHour) return "everyone";
  return "ok";
}

/** The `busy` query value the form page reads, per verdict. */
export const BUSY_PARAM: Record<Exclude<StartVerdict, "ok">, string> = { pool: "1", visitor: "you", everyone: "all" };

/** The `busy` value when the same service and address type was verified recently (see retest-cooldown.ts). */
export const BUSY_FRESH = "fresh";

/**
 * The part of a client address that stands for one visitor: an IPv4 address,
 * or the /64 network of an IPv6 address (one home or phone usually holds a
 * whole /64 and rotates within it). null if the value is not an address.
 */
export function visitorNetwork(raw: string | null | undefined): string | null {
  const ip = raw?.split(",")[0]?.trim();
  if (!ip) return null;
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (mapped) return isIP(mapped[1]) === 4 ? mapped[1] : null;
  const kind = isIP(ip);
  if (kind === 4) return ip;
  if (kind !== 6) return null;
  const [head, tail = ""] = ip.toLowerCase().split("%")[0].split("::");
  const left = head ? head.split(":") : [];
  const right = ip.includes("::") ? (tail ? tail.split(":") : []) : [];
  const groups = [...left, ...Array(8 - left.length - right.length).fill("0"), ...right];
  return `${groups
    .slice(0, 4)
    .map((g) => g.padStart(4, "0"))
    .join(":")}::/64`;
}
