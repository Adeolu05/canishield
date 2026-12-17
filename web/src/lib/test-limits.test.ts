import { test } from "node:test";
import assert from "node:assert/strict";
import { BUSY_PARAM, TEST_LIMITS, startVerdict, visitorNetwork, type StartCounts } from "./test-limits";

const L = TEST_LIMITS.mainnet;
const base: StartCounts = { waiting: 0, available: 50, allLastHour: 0, visitorLastHour: 0, visitorLastDay: 0 };

test("limits: a first test starts", () => {
  assert.equal(startVerdict(L, base), "ok");
});

test("limits: never queue more tests than keys left", () => {
  assert.equal(startVerdict(L, { ...base, waiting: 3, available: 3 }), "pool");
  assert.equal(startVerdict(L, { ...base, available: 0 }), "pool");
  assert.equal(startVerdict(L, { ...base, waiting: 2, available: 3 }), "ok");
});

test("limits: one visitor, per hour and per day", () => {
  assert.equal(startVerdict(L, { ...base, visitorLastHour: L.visitorPerHour - 1 }), "ok");
  assert.equal(startVerdict(L, { ...base, visitorLastHour: L.visitorPerHour }), "visitor");
  assert.equal(startVerdict(L, { ...base, visitorLastHour: 0, visitorLastDay: L.visitorPerDay }), "visitor");
});

test("limits: everyone together per hour", () => {
  assert.equal(startVerdict(L, { ...base, allLastHour: L.allPerHour }), "everyone");
});

test("limits: unknown visitors still face the pool and the global cap", () => {
  const anon = { ...base, visitorLastHour: null, visitorLastDay: null };
  assert.equal(startVerdict(L, anon), "ok");
  assert.equal(startVerdict(L, { ...anon, allLastHour: L.allPerHour }), "everyone");
});

test("limits: the pool outranks the other limits", () => {
  assert.equal(startVerdict(L, { ...base, available: 0, visitorLastHour: 99, allLastHour: 99 }), "pool");
});

test("limits: each refusal has its own busy value", () => {
  assert.deepEqual(new Set(Object.values(BUSY_PARAM)).size, 3);
});

test("limits: mainnet is the strictest network", () => {
  assert.ok(TEST_LIMITS.mainnet.allPerHour <= TEST_LIMITS.testnet.allPerHour);
  assert.ok(TEST_LIMITS.mainnet.visitorPerHour <= TEST_LIMITS.mainnet.visitorPerDay);
});

test("visitor: IPv4 stays as is, the first forwarded address wins", () => {
  assert.equal(visitorNetwork("203.0.113.7"), "203.0.113.7");
  assert.equal(visitorNetwork("203.0.113.7, 10.0.0.1"), "203.0.113.7");
  assert.equal(visitorNetwork("::ffff:203.0.113.7"), "203.0.113.7");
});

test("visitor: IPv6 is grouped by its /64", () => {
  assert.equal(visitorNetwork("2001:db8:1:2:aaaa::1"), "2001:0db8:0001:0002::/64");
  assert.equal(visitorNetwork("2001:db8:1:2:bbbb:cccc:dddd:eeee"), "2001:0db8:0001:0002::/64");
  assert.equal(visitorNetwork("2001:db8::1"), "2001:0db8:0000:0000::/64");
  assert.equal(visitorNetwork("::1"), "0000:0000:0000:0000::/64");
});

test("visitor: junk is no visitor", () => {
  for (const v of [null, undefined, "", "unknown", "300.1.1.1", "not-an-ip", "2001:db8::zz"]) assert.equal(visitorNetwork(v), null);
});
