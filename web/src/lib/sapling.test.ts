import { test } from "node:test";
import assert from "node:assert/strict";
import { PAUSE_COPY, SAPLING_SOURCES, SAPLING_UNCONFIRMED, SAPLING_WALLETS, STATUS_META, saplingPausePhase } from "./sapling";
import icons from "./service-icons.json";

const serviceIconSrc = (slug: string) => (icons as Record<string, string>)[slug];

test("sapling: every source is an https link with a label", () => {
  for (const s of Object.values(SAPLING_SOURCES)) {
    assert.ok(s.label.trim().length > 0);
    assert.equal(new URL(s.href).protocol, "https:", s.href);
  }
});

test("sapling: every wallet row is sourced, unique and has an icon", () => {
  const slugs = new Set<string>();
  for (const w of SAPLING_WALLETS) {
    assert.ok(!slugs.has(w.slug), `duplicate ${w.slug}`);
    slugs.add(w.slug);
    assert.ok(w.sources.length > 0, `${w.name} has no source`);
    assert.ok(STATUS_META[w.status], `${w.name} has an unknown status`);
    assert.ok(serviceIconSrc(w.slug), `${w.slug} has no icon`);
    assert.ok(w.how.length <= 320, `${w.name}: keep the row short`);
  }
});

test("sapling: an unconfirmed wallet is never also given a verdict", () => {
  const named = new Set(SAPLING_WALLETS.map((w) => w.name.toLowerCase()));
  for (const n of SAPLING_UNCONFIRMED) assert.ok(!named.has(n.toLowerCase()), n);
});

test("sapling: the pause wording follows the date", () => {
  assert.equal(saplingPausePhase(Date.UTC(2026, 11, 27)), "polling");
  // The community panel's poll runs to 23:59 UTC on 5 January.
  assert.equal(saplingPausePhase(Date.UTC(2027, 0, 5, 23, 59, 59)), "polling");
  assert.equal(saplingPausePhase(Date.UTC(2027, 0, 6)), "polled");
  assert.equal(saplingPausePhase(Date.UTC(2027, 0, 11, 23, 59, 59)), "polled");
  assert.equal(saplingPausePhase(Date.UTC(2027, 0, 12)), "due");
});

test("sapling: once the proposed date comes, nothing says the funds can still be spent", () => {
  const { hero, out, badge, decided } = PAUSE_COPY.due;
  assert.doesNotMatch([hero, out, badge, decided].join(" "), /still (be )?spen/i);
});
