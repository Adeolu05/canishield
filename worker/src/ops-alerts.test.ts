import { test } from "node:test";
import assert from "node:assert/strict";
import { OpsAlerts, Watch, opsTelegramConfig } from "./ops-alerts";
import type { Fetch } from "./explorer";

test("watch: a short blip never alerts", () => {
  const w = new Watch(5_000);
  assert.equal(w.observe("k", true, 0), null);
  assert.equal(w.observe("k", true, 4_000), null);
  assert.equal(w.observe("k", false, 4_500), null);
  assert.equal(w.observe("k", true, 9_000), null); // the clock starts again
});

test("watch: a lasting problem alerts once, then says when it clears", () => {
  const w = new Watch(5_000);
  w.observe("k", true, 0);
  assert.equal(w.observe("k", true, 5_000), "alert");
  assert.equal(w.observe("k", true, 60_000), null);
  assert.equal(w.observe("k", false, 61_000), "recovered");
  assert.equal(w.observe("k", false, 62_000), null);
});

test("watch: no hold alerts at once; problems are kept apart", () => {
  const w = new Watch(0);
  assert.equal(w.observe("a", true, 0), "alert");
  assert.equal(w.observe("b", true, 0), "alert");
  assert.equal(w.observe("a", true, 1), null);
});

test("watch: after a failed send it alerts again", () => {
  const w = new Watch(0);
  assert.equal(w.observe("k", true, 0), "alert");
  w.forget("k");
  assert.equal(w.observe("k", true, 1), "alert");
});

const TOKEN = "123456789:" + "A".repeat(35);

test("ops: sends to Telegram once and never logs the token", async () => {
  const sent: string[] = [];
  const fake = (async (url: string, init: RequestInit) => {
    sent.push(`${url} ${init.body}`);
    return new Response("{}", { status: 200 });
  }) as unknown as Fetch;
  const logs: string[] = [];
  const orig = console.error;
  console.error = (...a: unknown[]) => void logs.push(a.join(" "));
  try {
    const ops = new OpsAlerts("mainnet", { TELEGRAM_BOT_TOKEN: TOKEN, TELEGRAM_CHAT_ID: "@canishield_status", TELEGRAM_OPS_CHAT_ID: "123456789" }, fake);
    await ops.problem("keys-low", true, "3 unused test keys left.");
    await ops.problem("keys-low", true, "3 unused test keys left.");
    await ops.problem("keys-low", false, "3 unused test keys left.");
  } finally {
    console.error = orig;
  }
  assert.equal(sent.length, 2);
  assert.match(sent[0], /CanIShield mainnet: 3 unused test keys left/);
  assert.match(sent[1], /resolved/);
  assert.ok(logs.every((l) => !l.includes(TOKEN)));
});

test("ops: without Telegram it only logs", async () => {
  const fake = (async () => {
    throw new Error("must not be called");
  }) as unknown as Fetch;
  const orig = console.error;
  console.error = () => {};
  try {
    await new OpsAlerts("testnet", {}, fake).problem("x", true, "y");
  } finally {
    console.error = orig;
  }
});

test("ops: never to the public status channel", () => {
  const warn = console.warn;
  console.warn = () => {};
  try {
    // Only the public channel set: operator alerts stay in the logs.
    assert.equal(opsTelegramConfig({ TELEGRAM_BOT_TOKEN: TOKEN, TELEGRAM_CHAT_ID: "@canishield_status" }), null);
    // The ops chat set to the public channel itself: refused.
    assert.equal(opsTelegramConfig({ TELEGRAM_BOT_TOKEN: TOKEN, TELEGRAM_CHAT_ID: "-1001234567", TELEGRAM_OPS_CHAT_ID: "-1001234567" }), null);
    assert.equal(opsTelegramConfig({ TELEGRAM_BOT_TOKEN: TOKEN, TELEGRAM_OPS_CHAT_ID: "not a chat" }), null);
    assert.deepEqual(opsTelegramConfig({ TELEGRAM_BOT_TOKEN: TOKEN, TELEGRAM_OPS_CHAT_ID: "123456789" }), { token: TOKEN, chat: "123456789" });
  } finally {
    console.warn = warn;
  }
});
