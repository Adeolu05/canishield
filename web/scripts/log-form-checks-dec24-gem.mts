// One-off: log the Dec 24, 2026 send-form checks for Gem Wallet (the two
// unified address types) from screenshots on disk, and mark them reviewed by
// the maintainer. Gem's transparent send was verified on-chain the same day
// (test ef9c2203); these two show its Send screen refusing unified addresses.
// Same code as /report/form-check: parseFormCheck (fields), checkEvidence
// (PNG/JPEG bytes, size, metadata stripped), saveFormCheck (generated name
// under public/evidence, community report), then markReviewed.
// Dry run by default; --apply stores. Skips checks already logged for that day.
//
//   $env:DATABASE_URL = Read-Host -MaskInput "Railway DATABASE_URL"
//   cd web; npx tsx scripts/log-form-checks-dec24-gem.mts [--apply]
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { and, eq, sql } from "drizzle-orm";
import { createDb, reports, services, tests, type AddressType } from "@zecproof/db";
import { FORM_CHECK_METHOD, checkEvidence, parseFormCheck } from "../src/lib/form-check";
import { markReviewed, saveFormCheck } from "../src/lib/form-check-store";

const SOURCE_DIR = process.env.FORM_CHECK_SOURCE_DIR ?? "C:\\Users\\USER\\Downloads\\zecproof_exchanges_test\\dec-recheck";
const OBSERVED = "2026-12-24";
const REVIEWER = "David Peluola (maintainer)";

// The reference addresses: the Trust Wallet mainnet test addresses used for every earlier form check (checked against the DB below).
const REFERENCE: Record<AddressType, string> = {
  ironwood_ua: "u1a5qtpxl7fl6cz6nrmcpnhpa2kgmxyreat94j7a0vsmxyf3gguflq48rkfm5e88ydcqcj9vr32jp2094p40qgm6hrps69g7t37ywdm0fj",
  full_ua:
    "u1htzfjg489ed68p2zwr9m282q5psrm2lnscy9suw94gx9lekhq6jg72qd2w454mnvfk0a486g6p80r6k7jch99wcsac6thl84vzvlyduh36rkc309mxn7zr372yg3f6kkl6yxc3e2ttm",
  transparent: "t1UNFPmPYCyK9eNECvB51njwbjo3s3f8yzP",
};

const FILE_PART: Record<AddressType, string> = { ironwood_ua: "ironwood", full_ua: "fullua", transparent: "t" };

interface Check {
  slug: string;
  type: AddressType;
  result: "form_accepted" | "address_rejected";
  errorText?: string;
  note?: string;
}

const GEM_ERROR = "Invalid Zcash address";
const GEM =
  "Gem Wallet for Android 2.114.115, Send: Recipient screen. Checked after NU8 (block 3,685,000). The field shows the end of the pasted address.";

const CHECKS: Check[] = [
  { slug: "gem-wallet", type: "ironwood_ua", result: "address_rejected", errorText: GEM_ERROR, note: GEM },
  { slug: "gem-wallet", type: "full_ua", result: "address_rejected", errorText: GEM_ERROR, note: GEM },
];

async function screenshot(slug: string, type: AddressType) {
  for (const ext of ["png", "jpg"]) {
    const path = join(SOURCE_DIR, slug, `${slug}-${FILE_PART[type]}.${ext}`);
    try {
      return { path, bytes: new Uint8Array(await readFile(path)) };
    } catch {}
  }
  throw new Error(`No screenshot for ${slug} ${type} in ${join(SOURCE_DIR, slug)}`);
}

async function main() {
  const apply = process.argv.includes("--apply");
  const db = createDb();
  try {
    // The reference addresses must be Trust Wallet mainnet test addresses of the matching type.
    for (const type of Object.keys(REFERENCE) as AddressType[]) {
      const [t] = await db
        .select({ id: tests.id })
        .from(tests)
        .innerJoin(services, eq(services.id, tests.serviceId))
        .where(
          and(
            eq(services.slug, "trust-wallet"),
            eq(tests.network, "mainnet"),
            eq(tests.addressType, type),
            eq(tests.receiveAddress, REFERENCE[type]),
          ),
        )
        .limit(1);
      if (!t) throw new Error(`Reference ${type} is not a Trust Wallet mainnet test address.`);
    }

    // Read and check everything before storing anything, so a bad file stops the run early.
    const today = new Date(`${OBSERVED}T23:00:00Z`);
    const ready = [];
    for (const c of CHECKS) {
      const [svc] = await db.select({ id: services.id }).from(services).where(eq(services.slug, c.slug));
      if (!svc) throw new Error(`Unknown service ${c.slug}`);
      const fields: Record<string, string | undefined> = {
        serviceId: svc.id,
        addressType: c.type,
        address: REFERENCE[c.type],
        result: c.result,
        errorText: c.errorText,
        observedAt: OBSERVED,
        note: c.note,
      };
      const parsed = parseFormCheck((name) => fields[name] ?? null, today);
      if (!parsed.ok) throw new Error(`${c.slug} ${c.type}: ${parsed.errors.join(" ")}`);
      const shot = await screenshot(c.slug, c.type);
      const evidence = checkEvidence(shot.bytes);
      if (!evidence.ok) throw new Error(`${c.slug} ${c.type}: ${evidence.error}`);
      ready.push({ c, svc, input: parsed.value, shot, evidence });
    }

    let stored = 0;
    const savedIds: string[] = [];
    for (const { c, svc, input, shot, evidence } of ready) {
      const [dupe] = await db
        .select({ id: reports.id })
        .from(reports)
        .where(
          and(
            eq(reports.serviceId, svc.id),
            eq(reports.method, FORM_CHECK_METHOD),
            eq(reports.addressType, c.type),
            sql`${reports.observedAt}::date = ${OBSERVED}::date`,
          ),
        );
      const what = `${c.slug.padEnd(8)} ${c.type.padEnd(12)} ${c.result.padEnd(17)} ${shot.bytes.length} B -> ${evidence.bytes.length} B (${evidence.format})`;
      if (dupe) {
        console.log(`  skip   ${what}: already logged as ${dupe.id}`);
        continue;
      }
      if (!apply) {
        console.log(`  ok     ${what}`);
        continue;
      }
      const saved = await saveFormCheck(db, input, evidence);
      if (!saved.ok) throw new Error(`${c.slug} ${c.type}: ${saved.error}`);
      stored++;
      savedIds.push(saved.id);
      console.log(`  saved  ${what} as report ${saved.id}, public/evidence/${saved.file}`);
    }
    if (apply && savedIds.length) {
      const reviewed = await markReviewed(db, savedIds, REVIEWER);
      console.log(`  reviewed ${reviewed.length} report(s) as ${REVIEWER}`);
    }
    console.log(apply ? `\n${stored} form check(s) stored.` : "\nDry run: nothing stored. Re-run with --apply.");
  } finally {
    await db.$client.end();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
