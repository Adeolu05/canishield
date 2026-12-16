import { test } from "node:test";
import assert from "node:assert/strict";
import { NU8_MAINNET_HEIGHT, formatRemaining, nu8CardKey, nu8ShareText, nu8State } from "./nu8";
import { isCardFormat } from "./card-formats";

const seen = new Date(Date.UTC(2026, 11, 10, 22, 0, 0));
const hb = (o: Partial<{ tip: number | null; upgradeName: string | null; upgradeHeight: number | null }>) => ({
  tip: 3_660_000,
  seenAt: seen,
  upgradeName: null,
  upgradeHeight: null,
  ...o,
});

test("nu8: unknown without a tip", () => {
  assert.deepEqual(nu8State(null), { phase: "unknown" });
  assert.deepEqual(nu8State(hb({ tip: null })), { phase: "unknown" });
  assert.deepEqual(nu8State(hb({ tip: 0 })), { phase: "unknown" });
});

test("nu8: unscheduled until the network reports a height", () => {
  assert.deepEqual(nu8State(hb({})), { phase: "unscheduled", tip: 3_660_000 });
  // a height of zero means none scheduled
  assert.deepEqual(nu8State(hb({ upgradeName: "NU8", upgradeHeight: 0 })), { phase: "unscheduled", tip: 3_660_000 });
  // another upgrade's height is never shown as NU8's
  assert.deepEqual(nu8State(hb({ upgradeName: "NU9", upgradeHeight: 3_700_000 })), { phase: "unscheduled", tip: 3_660_000 });
});

test("nu8: blocks left and an estimate at 25 s per block, from when the tip was seen", () => {
  const s = nu8State(hb({ upgradeName: "NU8", upgradeHeight: 3_661_000 }));
  assert.equal(s.phase, "upcoming");
  if (s.phase !== "upcoming") return;
  assert.equal(s.blocksLeft, 1000);
  assert.equal(s.etaMs, seen.getTime() + 1000 * 25_000);
  assert.equal(nu8State(hb({ upgradeName: "Nu8", upgradeHeight: 3_661_000 })).phase, "upcoming");
});

test("nu8: live from the activation height, also once endpoints stop reporting it", () => {
  assert.deepEqual(nu8State(hb({ upgradeName: "NU8", upgradeHeight: 3_660_000 })), { phase: "live", tip: 3_660_000, height: 3_660_000, blocksSince: 0 });
  assert.deepEqual(nu8State(hb({ tip: 3_660_010 }), 3_660_000), { phase: "live", tip: 3_660_010, height: 3_660_000, blocksSince: 10 });
});

test("nu8: Mainnet counts down to the ZIP 280 height when the endpoint reports none", () => {
  assert.equal(NU8_MAINNET_HEIGHT, 3_685_000);
  const s = nu8State(hb({}), NU8_MAINNET_HEIGHT);
  assert.equal(s.phase, "upcoming");
  if (s.phase !== "upcoming") return;
  assert.equal(s.height, 3_685_000);
  assert.equal(s.blocksLeft, 25_000);
  // a height the endpoint reports for NU8 still wins
  const r = nu8State(hb({ upgradeName: "NU8", upgradeHeight: 3_690_000 }), NU8_MAINNET_HEIGHT);
  assert.equal(r.phase === "upcoming" && r.height, 3_690_000);
});

test("nu8: remaining time reads plainly", () => {
  assert.equal(formatRemaining(30_000), "under a minute");
  assert.equal(formatRemaining(12 * 60_000), "12 min");
  assert.equal(formatRemaining((2 * 60 + 5) * 60_000), "2 h 5 min");
  assert.equal(formatRemaining((3 * 24 + 4) * 3600_000), "3 d 4 h");
});

test("nu8CardKey steps by 10 blocks far out, every block in the final approach, by 100 once live", () => {
  const up = (blocksLeft: number) => ({ phase: "upcoming" as const, tip: NU8_MAINNET_HEIGHT - blocksLeft, height: NU8_MAINNET_HEIGHT, blocksLeft, etaMs: 0 });
  assert.equal(nu8CardKey(up(2028)), "2030");
  assert.equal(nu8CardKey(up(2021)), "2030");
  assert.equal(nu8CardKey(up(101)), "110");
  assert.equal(nu8CardKey(up(100)), "100");
  assert.equal(nu8CardKey(up(7)), "7");
  const live = (blocksSince: number) => ({ phase: "live" as const, tip: NU8_MAINNET_HEIGHT + blocksSince, height: NU8_MAINNET_HEIGHT, blocksSince });
  assert.equal(nu8CardKey(live(0)), "live0");
  assert.equal(nu8CardKey(live(99)), "live0");
  assert.equal(nu8CardKey(live(250)), "live200");
  assert.equal(nu8CardKey({ phase: "unknown" }), "unknown");
  assert.equal(nu8CardKey({ phase: "unscheduled", tip: 1 }), "unscheduled");
});

test("nu8ShareText: countdown, any moment, live and no reading", () => {
  const up = { phase: "upcoming" as const, tip: NU8_MAINNET_HEIGHT - 2028, height: NU8_MAINNET_HEIGHT, blocksLeft: 2028, etaMs: 0 };
  assert.equal(nu8ShareText(up, (13 * 60 + 52) * 60_000), "Zcash NU8 activates in about 13 h 52 min (2,028 blocks to go). Is your ZEC ready?");
  assert.equal(nu8ShareText({ ...up, blocksLeft: 1 }, 30_000), "Zcash NU8 activates in under a minute (1 block to go). Is your ZEC ready?");
  assert.equal(nu8ShareText(up, 0), "Zcash NU8 activates any moment now, at block 3,685,000. Is your ZEC ready?");
  assert.equal(nu8ShareText({ phase: "live", tip: NU8_MAINNET_HEIGHT + 5, height: NU8_MAINNET_HEIGHT, blocksSince: 5 }, null), "NU8 is live on Zcash. Sapling is closed to new deposits. Here's what to check:");
  assert.equal(nu8ShareText({ phase: "unknown" }, null), "Zcash NU8 activates at block 3,685,000. Is your ZEC ready?");
  for (const s of [nu8ShareText(up, 1e7), nu8ShareText({ phase: "unknown" }, null)]) assert.ok(!s.includes("\u2014"), "no em dashes");
});

test("isCardFormat accepts the three shapes only, never inherited keys", () => {
  for (const f of ["wide", "square", "story"]) assert.ok(isCardFormat(f));
  for (const f of [null, "", "toString", "__proto__", "constructor", "WIDE"]) assert.ok(!isCardFormat(f));
});
