// When a service and address type can be tested again on mainnet. Pure, for tests.
//
// Every mainnet test uses up a one-time address, so the same service and
// address type isn't retested while its result is fresh: for 30 days after
// it was verified. The one exception is a network upgrade: the first test
// after an upgrade activates is always open, because that is when shielded
// sending is most likely to break (NU8 showed it). Address types that were
// never tested for a service are always open.

export const RETEST_AFTER_DAYS = 30;

export interface LastResult {
  /** When it was verified (or last seen, while it is still confirming). */
  at: Date;
  /** The block its payment landed in. */
  height: number;
}

export interface Upgrade {
  /** Activation height of the latest network upgrade the scanner knows of. */
  height: number;
}

/**
 * When testing opens again, or null when it is open now.
 * `tip` is the chain height the scanner last saw.
 */
export function retestOpensAt(last: LastResult | null, upgrade: Upgrade | null, tip: number | null, now: Date): Date | null {
  if (!last) return null;
  // An upgrade that has activated since the last result: test it again now.
  if (upgrade && tip != null && tip >= upgrade.height && last.height < upgrade.height) return null;
  const opens = new Date(last.at.getTime() + RETEST_AFTER_DAYS * 86_400_000);
  return opens.getTime() > now.getTime() ? opens : null;
}
