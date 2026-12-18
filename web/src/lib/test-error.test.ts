import { test } from "node:test";
import assert from "node:assert/strict";
import { plainTestError } from "./test-error";

test("test error: connection trouble reads as a retry, not a failure", () => {
  for (const raw of [
    "14 UNAVAILABLE: No connection established. Last error: Error: connect ECONNREFUSED 127.0.0.1:443",
    "4 DEADLINE_EXCEEDED: Deadline exceeded",
    "getaddrinfo EAI_AGAIN na.zec.rocks",
    "No endpoint available",
  ]) {
    const e = plainTestError(raw);
    assert.equal(e.retrying, true, raw);
    assert.match(e.text, /lost its connection/);
    assert.doesNotMatch(e.text, /UNAVAILABLE|ECONN|DEADLINE/);
  }
});

test("test error: explorer messages", () => {
  assert.match(plainTestError("Waiting for explorer (Blockchair): not indexed yet").text, /block explorer to show/);
  const d = plainTestError("Explorer disagrees (Blockchair): block hash differs");
  assert.equal(d.retrying, false);
  assert.match(d.text, /checked by hand/);
});

test("test error: anything else still says nothing is lost", () => {
  const e = plainTestError("invalid consensus branch id 0x42e13092");
  assert.equal(e.retrying, true);
  assert.match(e.text, /Nothing is lost/);
});
