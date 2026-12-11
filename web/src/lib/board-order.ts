// How the board orders tested services: one group per outcome, best outcome first.
// Inside a group, services proven both ways (a verified shielded withdrawal and a
// credited deposit from a shielded wallet) come first, then the rest by name.
import type { Readiness } from "./evidence";
import { READINESS_ORDER } from "./present";

export interface Orderable {
  readiness: Readiness;
  name: string;
  bothWays?: string;
}

export interface TestedGroup<T extends Orderable> {
  readiness: Readiness;
  rows: T[];
}

/** True when a service has a verified shielded withdrawal and a credited shielded-wallet deposit. */
export function isBothWays(readiness: Readiness, depositCredited: boolean | undefined): boolean {
  return (readiness === "ironwood" || readiness === "shielded_other") && depositCredited === true;
}

export function groupTested<T extends Orderable>(rows: T[]): TestedGroup<T>[] {
  const order = (a: T, b: T) => Number(!!b.bothWays) - Number(!!a.bothWays) || a.name.localeCompare(b.name);
  return READINESS_ORDER.filter((r) => r !== "untested")
    .map((readiness) => ({ readiness, rows: rows.filter((r) => r.readiness === readiness).sort(order) }))
    .filter((g) => g.rows.length > 0);
}
