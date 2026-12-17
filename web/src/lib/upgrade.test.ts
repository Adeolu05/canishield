import { test } from "node:test";
import assert from "node:assert/strict";
import { retestsAfter, upgradeSide } from "./upgrade";

const H = 3_685_000;

test("upgradeSide: after if any payment landed at or after activation", () => {
  assert.equal(upgradeSide([3_600_000, H], H), "after");
  assert.equal(upgradeSide([H + 1], H), "after");
  assert.equal(upgradeSide([3_600_000, H - 1], H), "before");
  assert.equal(upgradeSide([], H), null);
  assert.equal(upgradeSide([null, undefined], H), null);
});

test("retestsAfter: first post-activation payment per service, ordered by block", () => {
  const services = new Map([
    ["a", { name: "Zingo", slug: "zingo" }],
    ["b", { name: "ZKOOL", slug: "zkool" }],
  ]);
  const rows = retestsAfter(
    [
      { serviceId: "a", receivedHeight: H + 993, receivedPool: "ironwood", receivedTxid: "t2" },
      { serviceId: "a", receivedHeight: H + 2000, receivedPool: "ironwood", receivedTxid: "t3" },
      { serviceId: "b", receivedHeight: H + 723, receivedPool: "ironwood", receivedTxid: "t1" },
      { serviceId: "b", receivedHeight: H - 5, receivedPool: "ironwood", receivedTxid: "old" },
      { serviceId: "x", receivedHeight: H + 1, receivedPool: "ironwood", receivedTxid: "unknown service" },
      { serviceId: "a", receivedHeight: null, receivedPool: "ironwood", receivedTxid: "no height" },
    ],
    services,
    H,
  );
  assert.deepEqual(
    rows.map((r) => [r.slug, r.height, r.txid]),
    [
      ["zkool", H + 723, "t1"],
      ["zingo", H + 993, "t2"],
    ],
  );
});
