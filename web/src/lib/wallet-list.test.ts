import { test } from "node:test";
import assert from "node:assert/strict";
import { walletListItems } from "./wallet-list";

const H = 3_685_000;
const svc = (id: string, slug: string, name: string, kind = "exchange") =>
  ({ id, slug, name, kind, networks: ["mainnet"] }) as never;
const none = { ironwood_ua: { tier: "none" }, full_ua: { tier: "none" }, transparent: { tier: "none" } } as never;

test("walletListItems: plain verdicts, best shielded pool, NU8 flag, sorted by name", () => {
  const d = new Date("2026-12-17T10:00:00Z");
  const items = walletListItems(
    [
      { service: svc("b", "zingo", "Zingo", "wallet"), cells: { ...(none as object), ironwood_ua: { tier: "verified", date: d } } as never, readiness: "ironwood" },
      { service: svc("a", "binance", "Binance"), cells: none, readiness: "untested" },
      { service: svc("c", "kraken", "Kraken"), cells: none, readiness: "transparent_only" },
    ],
    [
      { serviceId: "b", receivedPool: "ironwood", receivedHeight: H + 993 } as never,
      { serviceId: "c", receivedPool: "transparent", receivedHeight: H - 10 } as never,
    ],
    "https://canishield.app",
    H,
  );
  assert.deepEqual(
    items.map((i) => [i.slug, i.verdict, i.pool, i.lastChecked, i.testedAfterNu8]),
    [
      ["binance", "no_proof", null, null, false],
      ["kraken", "public_only", null, null, false],
      ["zingo", "private", "ironwood", "2026-12-17", true],
    ],
  );
  assert.equal(items[2].url, "https://canishield.app/services/zingo");
});
