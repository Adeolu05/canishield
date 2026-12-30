import assert from "node:assert/strict";
import { test } from "node:test";
import { OFFICIAL_RULES, officialHost, officialLabel, officialRule, officialSentence, serviceQuestion } from "./official";
import { pickService } from "./pick-service";
import { plainStatus } from "./plain";
import { officialFirst, type ClaimLine } from "./research";

// The one site each row may be read from: a rule is the service's own words or it isn't here.
const OWN_SITE: Record<string, string> = {
  coinbase: "coinbase.com",
  exodus: "exodus.com",
  kraken: "support.kraken.com",
  ledger: "ledger.com",
  robinhood: "robinhood.com",
  trezor: "trezor.io",
};

test("official rules: every row links the service's own https page and carries real dates", () => {
  assert.deepEqual(Object.keys(OFFICIAL_RULES).sort(), Object.keys(OWN_SITE).sort());
  for (const [slug, r] of Object.entries(OFFICIAL_RULES)) {
    assert.match(r.url, /^https:\/\//, slug);
    assert.equal(officialHost(r), OWN_SITE[slug], slug);
    for (const d of [r.readAt, r.pageDate].filter((x): x is string => !!x)) assert.equal(new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10), d, slug);
    if (r.pageDate) assert.ok(r.pageDate <= r.readAt, slug);
  }
});

test("official rules: mainnet only, and odd slugs find nothing", () => {
  assert.ok(officialRule("kraken", "mainnet"));
  assert.equal(officialRule("kraken", "testnet"), null);
  assert.equal(officialRule("constructor", "mainnet"), null);
  assert.equal(officialRule("binance", "mainnet"), null);
});

test("official rules: the words are attributed and never claim proof", () => {
  for (const [slug, r] of Object.entries(OFFICIAL_RULES)) {
    for (const s of [officialSentence(r, slug), officialLabel(r), r.detail]) assert.doesNotMatch(s, /verified|proven|proof|tested/i, slug);
    assert.match(officialSentence(r, slug), / says /, slug);
  }
});

const NOW = new Date("2026-12-31T12:00:00Z");
const base = { ownCheckedAt: null, listingReadAt: null, researchReadAt: null, zecHub: "transparent_only", researchSentence: null, now: NOW } as const;

test("status: an untested service answers with its own rule, says whose it is, and that nobody tested it", () => {
  const s = plainStatus({ ...base, readiness: "untested", kind: "exchange", official: { rule: OFFICIAL_RULES.kraken, name: "Kraken" } });
  assert.equal(s.line, "Kraken says it can't send ZEC to shielded addresses. Withdraw to a transparent address, then shield the coins in a wallet like Zodl or Zingo.");
  assert.equal(s.checked, "From Kraken's own site, read Dec 27. No shielded withdrawal tested by CanIShield yet.");
  const t = plainStatus({ ...base, readiness: "untested", kind: "hardware", official: { rule: OFFICIAL_RULES.trezor, name: "Trezor" } });
  assert.doesNotMatch(`${t.line} ${t.checked}`, /withdraw/i);
});

test("status: a service's own rule never replaces a real result", () => {
  for (const readiness of ["ironwood", "shielded_other", "transparent_only", "rejected"] as const) {
    const input = { ...base, readiness, kind: "exchange", ownCheckedAt: NOW } as const;
    assert.deepEqual(plainStatus({ ...input, official: { rule: OFFICIAL_RULES.ledger, name: "X" } }), plainStatus(input), readiness);
  }
});

test("titles ask what people type, and a wallet sends", () => {
  assert.equal(serviceQuestion("Kraken", "exchange", "mainnet"), "Can Kraken send ZEC to a shielded address?");
  assert.equal(serviceQuestion("Trezor", "hardware", "mainnet"), "Can Trezor send shielded ZEC?");
  assert.equal(serviceQuestion("fauzec", "faucet", "testnet"), "Can fauzec send TAZ to a shielded address? (testnet)");
});

test("board: services with their own rule come first, and the rest keep their order", () => {
  const c = (kind: ClaimLine["kind"]): ClaimLine => ({ kind, label: "", source: "", title: "", inactive: false });
  const rows = [
    { n: "a", claims: [c("listing")] },
    { n: "b", claims: [c("official"), c("listing")] },
    { n: "c", claims: [] },
    { n: "d", claims: [c("official")] },
  ];
  assert.deepEqual(officialFirst(rows).map((r) => r.n), ["b", "d", "a", "c"]);
});

test("forms: a link preselects by id or slug, and an unknown service selects nothing", () => {
  const services = [
    { id: "1", slug: "altquick" },
    { id: "2", slug: "near-intents" },
  ];
  assert.equal(pickService(services, "2"), "2");
  assert.equal(pickService(services, "near-intents"), "2");
  for (const bad of ["nope", "", undefined, null, ["2"], 2]) assert.equal(pickService(services, bad), undefined);
});
