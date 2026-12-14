import { test } from "node:test";
import assert from "node:assert/strict";
import { NU8_MAINNET_HEIGHT, formatRemaining, nu8State } from "./nu8";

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
