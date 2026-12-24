// One-off: log the Dec 24, 2026 withdrawal form re-checks for Binance, Bitget,
// MEXC, Gate, KuCoin and OKX (all three address types) from screenshots on
// disk, and mark them reviewed by the maintainer. First form checks after NU8;
// the November ones had gone stale. Same code as /report/form-check:
// parseFormCheck (fields), checkEvidence (PNG/JPEG bytes, size, metadata
// stripped), saveFormCheck (generated name under public/evidence, community
// report), then markReviewed.
// Dry run by default; --apply stores. Skips checks already logged for that day.
//
//   $env:DATABASE_URL = Read-Host -MaskInput "Railway DATABASE_URL"
//   cd web; npx tsx scripts/log-form-checks-dec24.mts [--apply]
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

const AFTER_NU8 = "First check after NU8 (block 3,685,000).";

const BINANCE_ERROR =
  "The withdrawal address format is wrong. Please check the withdrawal address length and character content and try again";
const BITGET_ERROR = "Enter a valid address";
const MEXC_ERROR = "Withdrawal address does not conform to the rules";
const GATE_ERROR = "Invalid withdrawal address format. Please check the address length and characters and try again.";
const KUCOIN_ERROR = "The entered address does not match a valid network. Please check the address or try a different one.";
const OKX_ERROR = "Incorrect address entered, check and try again.";

const BINANCE = `Binance app, Enter address step, logged in. ${AFTER_NU8}`;
const BITGET = `Bitget app, network ZEC (Zcash), logged in. ${AFTER_NU8}`;
const MEXC = `MEXC app, network ZEC, logged in. ${AFTER_NU8}`;
const GATE = `Gate app, Onchain tab, network ZEC, logged in. ${AFTER_NU8}`;
const KUCOIN = `KuCoin app, logged in. ${AFTER_NU8}`;
const OKX = `OKX web (mobile Chrome), logged in; the OKX app blocks screenshots. ${AFTER_NU8}`;

const CHECKS: Check[] = [
  { slug: "binance", type: "ironwood_ua", result: "address_rejected", errorText: BINANCE_ERROR, note: `${BINANCE} Next stays disabled.` },
  { slug: "binance", type: "full_ua", result: "address_rejected", errorText: BINANCE_ERROR, note: `${BINANCE} Next stays disabled.` },
  { slug: "binance", type: "transparent", result: "form_accepted", note: `${BINANCE} No error shown; Next becomes active.` },
  { slug: "bitget", type: "ironwood_ua", result: "address_rejected", errorText: BITGET_ERROR, note: BITGET },
  { slug: "bitget", type: "full_ua", result: "address_rejected", errorText: BITGET_ERROR, note: BITGET },
  {
    slug: "bitget",
    type: "transparent",
    result: "form_accepted",
    note: `${BITGET} No error shown. Minimum 0.0065864 ZEC; network fee 0.0005 ZEC.`,
  },
  { slug: "mexc", type: "ironwood_ua", result: "address_rejected", errorText: MEXC_ERROR, note: MEXC },
  {
    slug: "mexc",
    type: "full_ua",
    result: "address_rejected",
    errorText: MEXC_ERROR,
    note: `${MEXC} The address field scrolls: the screenshot shows the last 96 characters of the pasted address.`,
  },
  {
    slug: "mexc",
    type: "transparent",
    result: "form_accepted",
    note: `${MEXC} MEXC notice: "This address is automatically matched with withdrawal network ZEC". Minimum 0.015 ZEC; network fee 0.00035 ZEC.`,
  },
  { slug: "gate", type: "ironwood_ua", result: "address_rejected", errorText: GATE_ERROR, note: GATE },
  { slug: "gate", type: "full_ua", result: "address_rejected", errorText: GATE_ERROR, note: GATE },
  {
    slug: "gate",
    type: "transparent",
    result: "form_accepted",
    note: `${GATE} No error shown; Gate suggests a small first withdrawal to a new address. Minimum 0.010661 ZEC; network fee 0.000661 ZEC.`,
  },
  { slug: "kucoin", type: "ironwood_ua", result: "address_rejected", errorText: KUCOIN_ERROR, note: `${KUCOIN} Continue stays disabled.` },
  { slug: "kucoin", type: "full_ua", result: "address_rejected", errorText: KUCOIN_ERROR, note: `${KUCOIN} Continue stays disabled.` },
  {
    slug: "kucoin",
    type: "transparent",
    result: "form_accepted",
    note: `${KUCOIN} Zcash network detected; fee shown 0.005375 ZEC (including taxes).`,
  },
  { slug: "okx", type: "ironwood_ua", result: "address_rejected", errorText: OKX_ERROR, note: `${OKX} The field shows the start of the pasted address.` },
  { slug: "okx", type: "full_ua", result: "address_rejected", errorText: OKX_ERROR, note: `${OKX} The field shows the start of the pasted address.` },
  {
    slug: "okx",
    type: "transparent",
    result: "form_accepted",
    note: `${OKX} OKX notice: "Only ZEC withdrawals to transparent addresses are permitted." Minimum 0.02 ZEC; network fee 0.0005 ZEC.`,
  },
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
