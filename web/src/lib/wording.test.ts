import assert from "node:assert/strict";
import { test } from "node:test";
import { isSelfSend, moveWords } from "./wording";

test("wallets and hardware wallets send", () => {
  for (const kind of ["wallet", "hardware"] as const) {
    assert.equal(isSelfSend(kind), true, kind);
    assert.equal(moveWords(kind).action, "Send");
    assert.equal(moveWords(kind).pressed, "pressed send");
  }
});

test("exchanges, swaps and everything else withdraw", () => {
  for (const kind of ["exchange", "swap", "faucet", "other", null, undefined] as const) {
    assert.equal(isSelfSend(kind), false, String(kind));
    assert.equal(moveWords(kind).action, "Withdraw");
    assert.equal(moveWords(kind).noun, "withdrawal");
  }
});

test("the clock word follows the kind", () => {
  assert.equal(moveWords("wallet").timeWord, "send");
  assert.equal(moveWords("hardware").timeWord, "send");
  assert.equal(moveWords("exchange").timeWord, "request");
  assert.equal(moveWords("swap").timeWord, "request");
});
