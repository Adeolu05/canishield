import { test } from "node:test";
import assert from "node:assert/strict";
import { SAPLING_SOURCES, SAPLING_UNCONFIRMED, SAPLING_WALLETS, STATUS_META } from "./sapling";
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
