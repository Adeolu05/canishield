// npm run service:add -w @zecproof/db -- <slug>
//
// Puts a service its own team asked for on the mainnet board, as "Not tested
// yet". It adds one row and nothing else: no test, no claim. Safe to rerun: a
// service that is already there is left exactly as it is.
import { fileURLToPath } from "node:url";
import { createDb, services, type Db } from "./index";

/** Each one checked by hand before it was added: a real product, its official site, and who asked. */
export const REQUESTED = [
  {
    slug: "wizard",
    name: "Wizard",
    kind: "wallet",
    websiteUrl: "https://wizardwallet.app",
    notes: "Added at the request of its developer (GitHub issue #48, 31 Dec 2026).",
  },
] as const;

/** True if the service was added, false if it was already there. */
export async function addService(db: Db, slug: string): Promise<boolean> {
  const service = REQUESTED.find((s) => s.slug === slug);
  if (!service) throw new Error(`Unknown service "${slug}". Known: ${REQUESTED.map((s) => s.slug).join(", ")}.`);
  const added = await db
    .insert(services)
    .values({ ...service, networks: ["mainnet"] })
    .onConflictDoNothing({ target: services.slug })
    .returning({ id: services.id });
  return added.length === 1;
}

async function main() {
  const slug = process.argv[2];
  if (!slug) throw new Error("Say which one: npm run service:add -w @zecproof/db -- <slug>");
  const db = createDb();
  try {
    console.log((await addService(db, slug)) ? `Added ${slug} to the mainnet board, not tested yet.` : `${slug} is already there. Nothing changed.`);
  } finally {
    await db.$client.end();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  });
}
