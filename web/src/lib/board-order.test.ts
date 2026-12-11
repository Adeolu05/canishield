// The tested list groups by outcome and pins services proven both ways first.
import { test } from "node:test";
import assert from "node:assert/strict";
import { groupTested, isBothWays } from "./board-order";

test("both ways needs a verified shielded withdrawal and a credited deposit", () => {
  assert.equal(isBothWays("ironwood", true), true);
  assert.equal(isBothWays("shielded_other", true), true);
  assert.equal(isBothWays("ironwood", false), false);
  assert.equal(isBothWays("ironwood", undefined), false);
  // A credited deposit alone (Binance's TEX deposit) is not both ways.
  assert.equal(isBothWays("rejected", true), false);
  assert.equal(isBothWays("transparent_only", true), false);
});

test("groups run best outcome first and pin two-way services inside a group", () => {
  const rows = [
    { name: "Binance", readiness: "rejected" as const },
    { name: "Zodl", readiness: "ironwood" as const },
    { name: "Cake Wallet", readiness: "ironwood" as const },
    { name: "Trust Wallet", readiness: "transparent_only" as const },
    { name: "Gemini", readiness: "ironwood" as const, bothWays: "withdraw and deposit" },
  ];
  const groups = groupTested(rows);
  assert.deepEqual(
    groups.map((g) => g.readiness),
    ["ironwood", "transparent_only", "rejected"],
  );
  assert.deepEqual(
    groups[0].rows.map((r) => r.name),
    ["Gemini", "Cake Wallet", "Zodl"],
  );
});
