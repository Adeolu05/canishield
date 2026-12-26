// CanIShield data model.
//
// Three evidence tiers (docs/SPEC.md, "Evidence model"):
//   - tests with a receipt      → "on-chain verified": a throwaway key per
//                                 test, its viewing key published.
//   - reports, tier "community" → "community reported": observed but not
//                                 provable on-chain (e.g. a rejected address).
//   - reports, tier "listing"   → "unverified listing": imported from an
//                                 existing list, never tested.
// Plus research_claims: product-level claims from community research (e.g.
// "Ironwood supported"), kept apart from all three; never evidence.
//
// Networks: every test, report and pool key carries `network` with no default,
// and CHECK constraints tie keys and addresses to that network's encoding.
// Mainnet keys only ever come from an offline-generated key pool (keygen/).
import { sql, type SQL } from "drizzle-orm";
import { APP_VERSION_SQL_PATTERN } from "./app-version";
import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgSequence,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

const NETWORK_LIST = sql.raw("('mainnet', 'testnet')");

const ENCODING = {
  testnet: { ufvk: "uviewtest1", ua: "utest1", t: "tm" },
  mainnet: { ufvk: "uview1", ua: "u1", t: "t1" },
} as const;

/** Every listed column is NULL or encoded for the row's network (ua: UA only; address: UA or t-address). */
function matchesNetwork(
  network: AnyPgColumn,
  cols: { ufvk?: AnyPgColumn[]; ua?: AnyPgColumn[]; address?: AnyPgColumn[]; tAddress?: AnyPgColumn[] },
): SQL {
  const like = (c: AnyPgColumn, prefix: string) => sql`${c} LIKE ${sql.raw(`'${prefix}%'`)}`;
  const side = (net: keyof typeof ENCODING) => {
    const e = ENCODING[net];
    return sql.join(
      [
        sql`${network} = ${sql.raw(`'${net}'`)}`,
        ...(cols.ufvk ?? []).map((c) => sql`(${c} IS NULL OR ${like(c, e.ufvk)})`),
        ...(cols.ua ?? []).map((c) => sql`(${c} IS NULL OR ${like(c, e.ua)})`),
        ...(cols.address ?? []).map((c) => sql`(${c} IS NULL OR ${like(c, e.ua)} OR ${like(c, e.t)})`),
        ...(cols.tAddress ?? []).map((c) => sql`(${c} IS NULL OR ${like(c, e.t)})`),
      ],
      sql` AND `,
    );
  };
  return sql`(${side("testnet")}) OR (${side("mainnet")})`;
}

export const serviceKind = pgEnum("service_kind", ["exchange", "wallet", "swap", "faucet", "other", "hardware"]);

// MVP test matrix. Sapling is deferred: the scanner can detect Sapling notes,
// but nothing in the stack can derive a Sapling receiver yet.
export const addressType = pgEnum("address_type", ["ironwood_ua", "full_ua", "transparent"]);

export const pool = pgEnum("pool", ["ironwood", "orchard", "sapling", "transparent"]);

export const testStatus = pgEnum("test_status", [
  "pending", // created by a tester, no address yet
  "awaiting_payment", // worker assigned an address and is watching it
  "received", // payment found, confirmed and (mainnet) explorer-checked
  "address_rejected", // tester says the service refused the address
  "expired", // nothing arrived before expires_at
  "failed", // worker error, see `error`
  "confirming", // payment seen; waiting for confirmations and the explorer check
]);

export const reportOutcome = pgEnum("report_outcome", [
  "ironwood",
  "orchard",
  "sapling",
  "transparent",
  "address_rejected", // the service's form refused the address
  "form_accepted", // the form took the address; nothing was withdrawn
]);

export const reportTier = pgEnum("report_tier", ["community", "listing"]);

// How a community report was observed. NULL: the original "tester marked the
// address rejected during a test". A form check pastes a reference address
// into a service's withdrawal form without submitting: no key, no funds.
export const reportMethod = pgEnum("report_method", ["withdrawal_form_check"]);

export const reportStatus = pgEnum("report_status", ["unreviewed", "accepted", "rejected"]);

export const keyStatus = pgEnum("key_status", [
  "available",
  "assigned", // handed to exactly one test
  "burned", // had on-chain history before first use, or retired by hand
]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const services = pgTable(
  "services",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    kind: serviceKind("kind").notNull(),
    websiteUrl: text("website_url"),
    notes: text("notes"),
    /** Boards this service appears on. */
    networks: text("networks").array().notNull().default(sql`ARRAY['mainnet', 'testnet']::text[]`),
    ...timestamps,
  },
  (t) => [
    check(
      "services_networks_valid",
      sql`cardinality(${t.networks}) > 0 AND ${t.networks} <@ ARRAY['mainnet', 'testnet']::text[]`,
    ),
  ],
);

// One offline-generated batch of keys (keygen/). Seeds never reach the database.
export const keyBatches = pgTable(
  "key_batches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    batchId: text("batch_id").notNull().unique(), // from the batch file; re-import is refused
    network: text("network").notNull(),
    keyCount: integer("key_count").notNull(),
    birthdayHeight: integer("birthday_height").notNull(),
    derivation: text("derivation").notNull(), // library, version and path, from the batch file
    // The human check: one seed restored in a wallet showed matching receivers.
    verifiedIndex: integer("verified_index").notNull(),
    verifiedAddresses: text("verified_addresses").array().notNull(),
    verifiedReceivers: text("verified_receivers").array().notNull(),
    verifiedAt: timestamp("verified_at", { withTimezone: true }).notNull(),
    importedAt: timestamp("imported_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("key_batches_network_valid", sql`${t.network} IN ${NETWORK_LIST}`)],
);

// One seed per entry; the worker only ever sees the viewing key and addresses.
export const keyPool = pgTable(
  "key_pool",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    batchId: uuid("batch_id")
      .notNull()
      .references(() => keyBatches.id),
    batchIndex: integer("batch_index").notNull(),
    network: text("network").notNull(),
    ufvk: text("ufvk").notNull().unique(),
    ironwoodUa: text("ironwood_ua").notNull(),
    fullUa: text("full_ua").notNull(),
    transparentAddress: text("transparent_address").notNull(),
    birthdayHeight: integer("birthday_height").notNull(),
    status: keyStatus("status").notNull().default("available"),
    burnedReason: text("burned_reason"),
    assignedAt: timestamp("assigned_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    unique("key_pool_batch_index").on(t.batchId, t.batchIndex),
    index("key_pool_available_idx").on(t.network, t.status),
    check("key_pool_network_valid", sql`${t.network} IN ${NETWORK_LIST}`),
    check(
      "key_pool_matches_network",
      matchesNetwork(t.network, {
        ufvk: [t.ufvk],
        ua: [t.ironwoodUa, t.fullUa],
        tAddress: [t.transparentAddress],
      }),
    ),
  ],
);

// ZIP-32 account index for testnet dev-mode keys. Account 0 is reserved;
// ZIP-32 hardened account indexes must stay below 2^31.
export const testAccountIndexSeq = pgSequence("test_account_index_seq", {
  startWith: 1,
  minValue: 1,
  maxValue: 2147483647,
});

export const tests = pgTable(
  "tests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    addressType: addressType("address_type").notNull(),
    status: testStatus("status").notNull().default("pending"),
    network: text("network").notNull(), // no default: callers must say which network

    // Set by the worker when it assigns the test's address. At most one of:
    //   accountIndex: testnet dev mode, derived from the worker's test seed
    //   keyId:        a key-pool entry (the only option on mainnet)
    accountIndex: integer("account_index"),
    keyId: uuid("key_id")
      .unique()
      .references(() => keyPool.id),
    ufvk: text("ufvk"), // published so anyone can re-verify the receipt
    receiveAddress: text("receive_address"), // what the tester pastes into the service
    transparentAddress: text("transparent_address"), // t-receiver, for full_ua / transparent
    birthdayHeight: integer("birthday_height"),
    scannedToHeight: integer("scanned_to_height"),

    // First payment found. Further payments are ignored for now.
    receivedPool: pool("received_pool"),
    receivedTxid: text("received_txid"),
    receivedHeight: integer("received_height"),
    receivedBlockHash: text("received_block_hash"), // shielded receipts only
    receivedAmountZat: bigint("received_amount_zat", { mode: "number" }),
    receivedMemo: text("received_memo"),

    // Independent explorer confirmation of txid + block (required on mainnet).
    explorerName: text("explorer_name"),
    explorerConfirmedAt: timestamp("explorer_confirmed_at", { withTimezone: true }),

    // Timing (docs/SPEC-deposits-and-timing.md). requestedAt is what the
    // tester says they clicked "withdraw" at; blockTime is the header time of
    // the block the first payment landed in. Only their difference is shown.
    requestedAt: timestamp("requested_at", { withTimezone: true }),
    requestedEvidenceUrl: text("requested_evidence_url"),
    blockTime: timestamp("block_time", { withTimezone: true }),
    // sha256 of a random token set as an httpOnly cookie in the browser that
    // created the test. Only that browser can add the request time; the token
    // itself is never stored. NULL for tests created before this existed.
    testerTokenHash: text("tester_token_hash"),
    // Keyed hash of the starting visitor's network address (IPv6 by /64), only
    // to limit how many tests one visitor starts. The worker clears it after
    // 24 h. NULL once cleared, and for tests from before this existed.
    creatorHash: text("creator_hash"),

    // Maintainer review of a verified mainnet result before it counts on the
    // board and in the APIs. NULL: published without review (a repeat of what
    // the board already shows, testnet, or from before reviews existed).
    // "held": waiting; "approved": published; "rejected": never counted.
    review: text("review"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewNote: text("review_note"),
    // The payment arrived after the test's deadline, while the address was still being watched.
    latePayment: boolean("late_payment").notNull().default(false),

    testerNote: text("tester_note"),
    // The app version the tester says they used ("0.53.4, Android"). Typed by
    // the tester, never verified, and shown as such. See ./app-version.
    appVersion: text("app_version"),
    error: text("error"),

    assignedAt: timestamp("assigned_at", { withTimezone: true }),
    receivedAt: timestamp("received_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("tests_status_idx").on(t.network, t.status),
    index("tests_service_idx").on(t.network, t.serviceId, t.addressType),
    unique("tests_network_account_index").on(t.network, t.accountIndex),
    check("tests_network_valid", sql`${t.network} IN ${NETWORK_LIST}`),
    check("tests_review_valid", sql`${t.review} IS NULL OR ${t.review} IN ('held', 'approved', 'rejected')`),
    check("tests_app_version_valid", sql`${t.appVersion} IS NULL OR ${t.appVersion} ~ ${sql.raw(`'${APP_VERSION_SQL_PATTERN}'`)}`),
    check(
      "tests_matches_network",
      matchesNetwork(t.network, { ufvk: [t.ufvk], address: [t.receiveAddress], tAddress: [t.transparentAddress] }),
    ),
    // A mainnet key can never come from a seed the worker holds.
    check("tests_mainnet_uses_pool", sql`${t.network} <> 'mainnet' OR ${t.accountIndex} IS NULL`),
    check("tests_one_key_source", sql`${t.accountIndex} IS NULL OR ${t.keyId} IS NULL`),
  ],
);

export const reports = pgTable(
  "reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    network: text("network").notNull(),
    tier: reportTier("tier").notNull().default("community"),
    // Set when the report came from a test (e.g. the tester marked the address rejected).
    testId: uuid("test_id").references(() => tests.id, { onDelete: "set null" }),
    addressType: addressType("address_type"),
    outcome: reportOutcome("outcome").notNull(),
    txid: text("txid"),
    evidenceUrl: text("evidence_url"), // screenshot link; no upload storage yet
    sourceUrl: text("source_url"), // where an unverified listing was imported from
    sourceReadAt: timestamp("source_read_at", { withTimezone: true }), // when that source was read
    note: text("note"),
    status: reportStatus("status").notNull().default("unreviewed"),
    method: reportMethod("method"),
    errorText: text("error_text"), // the form's exact error message, if any
    observedAt: timestamp("observed_at", { withTimezone: true }), // when the check was done (else created_at)
    address: text("address"), // the address pasted into the form
    // Who moved a community report out of "unreviewed", and when (e.g. "David Peluola (maintainer)").
    reviewedBy: text("reviewed_by"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("reports_service_idx").on(t.network, t.serviceId),
    check("reports_network_valid", sql`${t.network} IN ${NETWORK_LIST}`),
    check(
      "reports_listing_has_source",
      sql`${t.tier} <> 'listing' OR (${t.sourceUrl} IS NOT NULL AND ${t.sourceReadAt} IS NOT NULL)`,
    ),
    // A form check is community evidence about the form only: accepted or rejected, never a pool.
    check(
      "reports_form_check_outcome",
      sql`${t.method} IS NULL OR (${t.tier} = 'community' AND ${t.outcome} IN ('form_accepted', 'address_rejected') AND ${t.addressType} IS NOT NULL AND ${t.address} IS NOT NULL)`,
    ),
    check("reports_address_network", matchesNetwork(t.network, { address: [t.address] })),
    // A reviewed community report always records who reviewed it and when.
    check(
      "reports_review_recorded",
      sql`${t.tier} <> 'community' OR ${t.status} = 'unreviewed' OR (${t.reviewedBy} IS NOT NULL AND ${t.reviewedAt} IS NOT NULL)`,
    ),
  ],
);

// ---- Deposit checks (docs/SPEC-deposits-and-timing.md, sections 5 to 8) ----
// The reverse of a withdrawal test: a tester sends a unique amount from their
// own shielded wallet to their own deposit address at a service, our worker
// checks the payment on-chain, and the tester reports whether it was credited.
// The deposit address, txid, exact amount, height and screenshot are private:
// the database refuses to publish a check until they are cleared.

export const depositAddressType = pgEnum("deposit_address_type", ["transparent_p2pkh", "transparent_p2sh", "tex", "unified", "sapling"]);
export const depositSource = pgEnum("deposit_source", [
  "ironwood",
  "orchard",
  "sapling",
  "via_tex_ironwood",
  "via_tex_orchard",
  "via_tex_sapling",
]);
export const depositResult = pgEnum("deposit_result", ["credited", "not_credited_24h", "held_for_review", "wallet_refused"]);
export const depositStatus = pgEnum("deposit_status", [
  "awaiting_tx", // check created; the tester has the amount, no txid yet
  "verifying", // txid given; the worker is checking it on-chain
  "onchain_ok", // payment verified; waiting for the tester's credit report
  "reported", // credit result in; waiting for review
  "published", // reviewed; private fields cleared
  "refused", // the on-chain check failed (refused_reason says why)
  "expired", // no txid in 48 h, or no credit report within 7 days
  "wallet_refused", // the tester's wallet could not pay this address (no txid)
]);

export const depositChecks = pgTable(
  "deposit_checks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    network: text("network").notNull(),
    status: depositStatus("status").notNull().default("awaiting_tx"),
    addressType: depositAddressType("address_type").notNull(),
    // For unified addresses: the receiver kinds, e.g. {orchard,p2pkh}. Never the address.
    uaReceivers: text("ua_receivers").array(),
    // HMAC-SHA256(server secret, address as it appears on-chain). Never the address. Cleared with the
    // other private fields once the check is finished, so finished rows can't be linked to each other.
    addressHmac: text("address_hmac"),
    checkAmountZat: bigint("check_amount_zat", { mode: "number" }), // private: cleared on publish
    wallet: text("wallet").notNull(), // e.g. "Zodl 3.18"
    txid: text("txid"), // private: cleared on publish
    txidHmac: text("txid_hmac").unique(), // stops the same tx being used twice
    height: integer("height"), // private: cleared on publish
    afterNu7: boolean("after_nu7"), // from the height, kept after the height is cleared
    // False when the deposit address keeps a shielded payment shielded (unified, Sapling): only the
    // source was checked on-chain, not the amount or the destination.
    destinationChecked: boolean("destination_checked"),
    txSubmittedAt: timestamp("tx_submitted_at", { withTimezone: true }), // when the tester gave the txid
    lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }), // the worker's last attempt
    blockTime: timestamp("block_time", { withTimezone: true }),
    source: depositSource("source"),
    result: depositResult("result"),
    creditedAt: timestamp("credited_at", { withTimezone: true }), // tester-reported
    confirmationsShown: integer("confirmations_shown"), // tester-reported, from the service's own UI
    evidenceUrl: text("evidence_url"), // private: cleared on publish
    refusedReason: text("refused_reason"),
    testerTokenHash: text("tester_token_hash"), // sha256 of the tester's cookie, like tests
    reviewedBy: text("reviewed_by"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ...timestamps,
  },
  (t) => [
    index("deposit_checks_service_idx").on(t.network, t.serviceId),
    index("deposit_checks_status_idx").on(t.network, t.status),
    check("deposit_checks_network_valid", sql`${t.network} IN ${NETWORK_LIST}`),
    check("deposit_checks_wallet_len", sql`char_length(${t.wallet}) BETWEEN 1 AND 80`),
    // Privacy, enforced here rather than remembered: a published check holds nothing that links it to a person.
    check(
      "deposit_checks_published_is_clean",
      sql`${t.status} <> 'published' OR (${t.reviewedBy} IS NOT NULL AND ${t.reviewedAt} IS NOT NULL AND ${t.txid} IS NULL AND ${t.checkAmountZat} IS NULL AND ${t.height} IS NULL AND ${t.evidenceUrl} IS NULL AND ${t.addressHmac} IS NULL)`,
    ),
    check("deposit_checks_credited_time", sql`${t.result} IS DISTINCT FROM 'credited' OR (${t.creditedAt} IS NOT NULL AND (${t.blockTime} IS NULL OR ${t.creditedAt} >= ${t.blockTime} - interval '5 minutes'))`),
    // Past awaiting_tx, every check has a txid, except one the wallet refused (or that expired waiting).
    check(
      "deposit_checks_has_tx",
      sql`${t.status} IN ('awaiting_tx', 'expired', 'wallet_refused') OR ${t.result} = 'wallet_refused' OR ${t.txidHmac} IS NOT NULL`,
    ),
    check("deposit_checks_wallet_refused", sql`${t.status} <> 'wallet_refused' OR ${t.result} = 'wallet_refused'`),
    check("deposit_checks_refused_reason", sql`${t.status} <> 'refused' OR ${t.refusedReason} IS NOT NULL`),
    check("deposit_checks_amount_positive", sql`${t.checkAmountZat} IS NULL OR ${t.checkAmountZat} > 0`),
    // Open checks always know their address hash; only finished ones may drop it.
    check("deposit_checks_open_has_address", sql`${t.status} NOT IN ('awaiting_tx', 'verifying', 'onchain_ok') OR ${t.addressHmac} IS NOT NULL`),
  ],
);

export type DepositCheck = typeof depositChecks.$inferSelect;
export type DepositAddressType = (typeof depositAddressType.enumValues)[number];
export type DepositSource = (typeof depositSource.enumValues)[number];
export type DepositResult = (typeof depositResult.enumValues)[number];
export type DepositStatus = (typeof depositStatus.enumValues)[number];

// Exit outcomes (docs/PLAN-exit-outcomes.md): what a service did with ZEC that came from the
// shielded pool, as reported by the person who sent it. Coarse on purpose: an amount range, the
// week, the route. Never an address, txid, exact amount or exact time, so a report can't be
// matched to a transaction. Nothing counts until the maintainer has reviewed it.
export const outcomeResult = pgEnum("outcome_result", [
  "credited", // arrived
  "held_then_credited", // paused for review, released after days_held
  "documents_requested", // asked for source of funds or ID
  "rejected", // refused the deposit, return promised but not yet made
  "refunded", // sent back
  "held_open", // not credited, not returned, still open after days_held
]);
export const amountBand = pgEnum("amount_band", ["under_1", "1_to_10", "10_to_100", "over_100", "unknown"]);
export const outcomeRoute = pgEnum("outcome_route", [
  "direct_shielded", // straight from a shielded address to the service
  "via_tex", // through the service's TEX address
  "via_transparent", // unshielded to a transparent address first
  "swap", // a swap or bridge (NEAR Intents and the like)
  "unknown",
]);

export const outcomeReports = pgTable(
  "outcome_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    network: text("network").notNull(),
    result: outcomeResult("result").notNull(),
    amountBand: amountBand("amount_band").notNull(),
    route: outcomeRoute("route").notNull().default("unknown"),
    weekOf: date("week_of").notNull(), // the Monday of the week it was sent, never the day
    daysHeld: integer("days_held"), // for held results: days until released, or held so far
    creditMinutes: integer("credit_minutes"), // for "credited": minutes until credited, rounded to 5
    sourceUrl: text("source_url"), // a public write-up of the case, when there is one; shown
    evidenceUrl: text("evidence_url"), // a screenshot link for the reviewer only; cleared on review, never shown
    note: text("note"),
    status: reportStatus("status").notNull().default("unreviewed"),
    reporterTokenHash: text("reporter_token_hash"), // sha256 of the reporter's cookie: one report per service per month
    reviewedBy: text("reviewed_by"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("outcome_reports_service_idx").on(t.network, t.serviceId, t.status),
    index("outcome_reports_status_idx").on(t.network, t.status),
    check("outcome_reports_network_valid", sql`${t.network} IN ${NETWORK_LIST}`),
    check("outcome_reports_week_is_monday", sql`extract(isodow from ${t.weekOf}) = 1`),
    check("outcome_reports_days_held_range", sql`${t.daysHeld} IS NULL OR ${t.daysHeld} BETWEEN 0 AND 3650`),
    check(
      "outcome_reports_days_held_when_held",
      sql`(${t.result} IN ('held_then_credited', 'held_open')) = (${t.daysHeld} IS NOT NULL)`,
    ),
    check(
      "outcome_reports_credit_minutes",
      sql`${t.creditMinutes} IS NULL OR (${t.result} = 'credited' AND ${t.creditMinutes} BETWEEN 0 AND 43200 AND ${t.creditMinutes} % 5 = 0)`,
    ),
    check("outcome_reports_evidence_https", sql`${t.evidenceUrl} IS NULL OR (${t.evidenceUrl} LIKE 'https://%' AND char_length(${t.evidenceUrl}) <= 500)`),
    check("outcome_reports_note_len", sql`${t.note} IS NULL OR char_length(${t.note}) BETWEEN 1 AND 280`),
    check("outcome_reports_source_https", sql`${t.sourceUrl} IS NULL OR (${t.sourceUrl} LIKE 'https://%' AND char_length(${t.sourceUrl}) <= 500)`),
    check("outcome_reports_reviewed", sql`${t.status} = 'unreviewed' OR (${t.reviewedBy} IS NOT NULL AND ${t.reviewedAt} IS NOT NULL)`),
  ],
);

export type OutcomeReport = typeof outcomeReports.$inferSelect;
export type OutcomeResult = (typeof outcomeResult.enumValues)[number];
export type AmountBand = (typeof amountBand.enumValues)[number];
export type OutcomeRoute = (typeof outcomeRoute.enumValues)[number];

// A product-level claim from community research (docs/research/), read from
// the product's official pages by a contributor. Not a test, not a listing:
// it never fills a matrix cell or moves readiness. One row per source and
// service; a re-import replaces only that source's rows.
export const researchClaim = pgEnum("research_claim", [
  "ironwood_supported",
  "shielded_supported", // shielded claimed, Ironwood not stated
  "transparent_only",
  "shielded_not_claimed", // ZEC supported, no shielded claim found
  "shielded_announced", // announced, not yet shipped
  "no_longer_supported", // dropped ZEC (delisted, discontinued)
  "no_current_release", // no current Zcash release found
  "listing_disputed", // listing status unclear; CanIShield check pending
]);

export const researchClaims = pgTable(
  "research_claims",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    network: text("network").notNull(),
    source: text("source").notNull(), // e.g. "orb"; see web/src/lib/evidence.ts RESEARCH_SOURCES
    claim: researchClaim("claim").notNull(),
    product: text("product").notNull(), // the row's name in the research, verbatim
    detail: text("detail"), // the researcher's own words
    officialUrl: text("official_url").notNull(), // the official page the claim was read from
    readAt: timestamp("read_at", { withTimezone: true }).notNull(),
    sourceFile: text("source_file").notNull(), // docs/research/… it was imported from
    ...timestamps,
  },
  (t) => [
    unique("research_claims_one_per_source").on(t.source, t.network, t.serviceId),
    check("research_claims_network_valid", sql`${t.network} IN ${NETWORK_LIST}`),
    check("research_claims_official_https", sql`${t.officialUrl} LIKE 'https://%'`),
  ],
);

export type Service = typeof services.$inferSelect;
export type ResearchClaimRow = typeof researchClaims.$inferSelect;
export type ResearchClaim = (typeof researchClaim.enumValues)[number];
export type Test = typeof tests.$inferSelect;
export type Report = typeof reports.$inferSelect;
export type KeyBatch = typeof keyBatches.$inferSelect;
export type PoolKey = typeof keyPool.$inferSelect;
export type AddressType = (typeof addressType.enumValues)[number];
export type Pool = (typeof pool.enumValues)[number];
export type TestStatus = (typeof testStatus.enumValues)[number];
export type ReportOutcome = (typeof reportOutcome.enumValues)[number];
export type ReportTier = (typeof reportTier.enumValues)[number];
export type ReportMethod = (typeof reportMethod.enumValues)[number];

// One row per network, upserted by the worker each cycle it reaches an
// endpoint. Read-only for the web app's "Scanner online" pill; not evidence.
export const workerHeartbeats = pgTable(
  "worker_heartbeats",
  {
    network: text("network").primaryKey(),
    tip: integer("tip").notNull(),
    endpoint: text("endpoint").notNull(),
    seenAt: timestamp("seen_at", { withTimezone: true }).notNull(),
    // The next network upgrade the endpoint reports as scheduled (GetLightdInfo), if any.
    upgradeName: text("upgrade_name"),
    upgradeHeight: integer("upgrade_height"),
  },
  (t) => [check("worker_heartbeats_network_valid", sql`${t.network} IN ${NETWORK_LIST}`)],
);

export type WorkerHeartbeat = typeof workerHeartbeats.$inferSelect;

// Recent block headers seen by the worker: height and header time only.
// Feeds the NU7 page's live chain strip and its pace estimate; not evidence.
// The worker keeps the newest 2,000 per network plus the NU7 activation window.
export const chainBlocks = pgTable(
  "chain_blocks",
  {
    network: text("network").notNull(),
    height: integer("height").notNull(),
    time: timestamp("time", { withTimezone: true }).notNull(),
    seenAt: timestamp("seen_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.network, t.height] }),
    check("chain_blocks_network_valid", sql`${t.network} IN ${NETWORK_LIST}`),
  ],
);

export type ChainBlock = typeof chainBlocks.$inferSelect;

// Live ZEC deposit and withdrawal status, read by the mainnet worker every few
// minutes from exchanges' own public APIs (worker/src/status-sources.ts).
// About the exchange taking ZEC at all, not shielded ZEC: never evidence, and
// never shown as a verdict. "unknown" whenever the feed can't be read.
// A state only becomes the shown one after two readings in a row agree, so one
// bad reply can't flip it. Not per network: exchanges have one mainnet status.
const FUNDING_STATES = sql.raw("('open', 'paused', 'unknown')");
const KNOWN_STATES = sql.raw("('open', 'paused')");

export const fundingStatus = pgTable(
  "funding_status",
  {
    serviceId: uuid("service_id")
      .primaryKey()
      .references(() => services.id, { onDelete: "cascade" }),
    source: text("source").notNull(), // where the data comes from, e.g. "Kraken public API"
    deposit: text("deposit").notNull().default("unknown"), // shown state
    withdraw: text("withdraw").notNull().default("unknown"),
    seenDeposit: text("seen_deposit").notNull().default("unknown"), // last raw reading, waiting for a second one
    seenWithdraw: text("seen_withdraw").notNull().default("unknown"),
    knownDeposit: text("known_deposit"), // last shown state that wasn't unknown: changes are announced against it
    knownWithdraw: text("known_withdraw"),
    confirmations: integer("confirmations"),
    note: text("note"),
    lastOkAt: timestamp("last_ok_at", { withTimezone: true }),
    lastError: text("last_error"),
    checkedAt: timestamp("checked_at", { withTimezone: true }).notNull(),
    changedAt: timestamp("changed_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    check("funding_status_states", sql`${t.deposit} IN ${FUNDING_STATES} AND ${t.withdraw} IN ${FUNDING_STATES} AND ${t.seenDeposit} IN ${FUNDING_STATES} AND ${t.seenWithdraw} IN ${FUNDING_STATES}`),
    check("funding_status_known", sql`(${t.knownDeposit} IS NULL OR ${t.knownDeposit} IN ${KNOWN_STATES}) AND (${t.knownWithdraw} IS NULL OR ${t.knownWithdraw} IN ${KNOWN_STATES})`),
    check("funding_status_confirmations", sql`${t.confirmations} IS NULL OR ${t.confirmations} BETWEEN 1 AND 10000`),
    check("funding_status_text_len", sql`char_length(${t.source}) BETWEEN 1 AND 80 AND (${t.note} IS NULL OR char_length(${t.note}) <= 80) AND (${t.lastError} IS NULL OR char_length(${t.lastError}) <= 120)`),
  ],
);

export type FundingStatus = typeof fundingStatus.$inferSelect;

// A confirmed change between open and paused, for the site's feed and alerts.
// Changes to or from unknown are not events.
export const fundingEvents = pgTable(
  "funding_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    side: text("side").notNull(),
    fromState: text("from_state").notNull(),
    toState: text("to_state").notNull(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
    notifiedAt: timestamp("notified_at", { withTimezone: true }), // when the alert went out; NULL until then
  },
  (t) => [
    index("funding_events_at_idx").on(t.at),
    check("funding_events_side", sql`${t.side} IN ('deposit', 'withdraw')`),
    check("funding_events_states", sql`${t.fromState} IN ${KNOWN_STATES} AND ${t.toState} IN ${KNOWN_STATES} AND ${t.fromState} <> ${t.toState}`),
  ],
);

export type FundingEvent = typeof fundingEvents.$inferSelect;
