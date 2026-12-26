import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultAddressType } from "./default-address-type";

const TYPES = ["ironwood_ua", "full_ua", "transparent"] as const;

test("starts on the first type when nothing is in cooldown", () => {
  assert.equal(defaultAddressType(TYPES, undefined, undefined), "ironwood_ua");
  assert.equal(defaultAddressType(TYPES, undefined, {}), "ironwood_ua");
});

test("skips a type that was verified recently", () => {
  assert.equal(defaultAddressType(TYPES, undefined, { ironwood_ua: { opensOn: "January 23" } }), "full_ua");
  assert.equal(defaultAddressType(TYPES, undefined, { ironwood_ua: {}, full_ua: {} }), "transparent");
});

test("the type named in the link wins, even in cooldown, so its notice can show", () => {
  assert.equal(defaultAddressType(TYPES, "ironwood_ua", { ironwood_ua: {} }), "ironwood_ua");
  assert.equal(defaultAddressType(TYPES, "transparent", undefined), "transparent");
});

test("falls back to the first type when every one is in cooldown", () => {
  assert.equal(defaultAddressType(TYPES, undefined, { ironwood_ua: {}, full_ua: {}, transparent: {} }), "ironwood_ua");
});
