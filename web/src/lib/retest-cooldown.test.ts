import { test } from "node:test";
import assert from "node:assert/strict";
import { RETEST_AFTER_DAYS, retestOpensAt } from "./retest-cooldown";

const NU8 = { height: 3_685_000 };
const day = 86_400_000;
const verified = new Date("2026-12-17T10:00:00Z");

test("cooldown: never tested is open", () => {
  assert.equal(retestOpensAt(null, NU8, 3_688_000, verified), null);
});

test("cooldown: a fresh result closes it for 30 days", () => {
  const last = { at: verified, height: 3_685_993 };
  const opens = retestOpensAt(last, NU8, 3_688_000, new Date(verified.getTime() + day));
  assert.equal(opens?.toISOString(), new Date(verified.getTime() + RETEST_AFTER_DAYS * day).toISOString());
  assert.equal(retestOpensAt(last, NU8, 3_688_000, new Date(verified.getTime() + RETEST_AFTER_DAYS * day + 1)), null);
});

test("cooldown: an upgrade since the last result opens it at once", () => {
  const before = { at: new Date("2026-12-16T10:00:00Z"), height: 3_684_500 };
  assert.equal(retestOpensAt(before, NU8, 3_685_100, new Date("2026-12-17T10:00:00Z")), null);
});

test("cooldown: an upgrade that hasn't activated yet doesn't", () => {
  const last = { at: verified, height: 3_685_993 };
  const nu9 = { height: 3_900_000 };
  assert.notEqual(retestOpensAt(last, nu9, 3_688_000, new Date(verified.getTime() + day)), null);
  // Once it activates, the result from before it no longer blocks.
  assert.equal(retestOpensAt(last, nu9, 3_900_001, new Date(verified.getTime() + day)), null);
});

test("cooldown: without a known upgrade or tip, only the 30 days count", () => {
  const last = { at: verified, height: 100 };
  assert.notEqual(retestOpensAt(last, null, null, new Date(verified.getTime() + day)), null);
  assert.notEqual(retestOpensAt(last, NU8, null, new Date(verified.getTime() + day)), null);
});
