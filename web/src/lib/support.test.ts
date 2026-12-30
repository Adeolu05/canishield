import assert from "node:assert/strict";
import { test } from "node:test";
import { receiversOf } from "@zecproof/zcash";
import { SUPPORT } from "./support";

test("support: the donation address is a mainnet unified address that can only be paid shielded", () => {
  assert.match(SUPPORT.address, /^u1[a-z0-9]+$/);
  const receivers = receiversOf(SUPPORT.address, "mainnet");
  // 0x03 is the Orchard-format receiver, which also receives into Ironwood. Anything
  // transparent (0x00, 0x01) would let a sender pay in public; Sapling (0x02) is closed to new ZEC.
  assert.deepEqual(receivers.map((r) => r.typecode), [3]);
});

test("support: the monthly cost is a plain dollar amount with a date", () => {
  assert.ok(SUPPORT.monthlyCostUsd > 0 && Number.isInteger(Math.round(SUPPORT.monthlyCostUsd * 100)));
  assert.match(SUPPORT.asOf, /^\d{4}-\d{2}-\d{2}$/);
});
