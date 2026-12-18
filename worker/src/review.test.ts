import { test } from "node:test";
import assert from "node:assert/strict";
import { publishesWithoutReview } from "./review";

const NU8 = 3_685_000;

test("review: the first result for a service and address type waits", () => {
  assert.equal(publishesWithoutReview({ pool: "ironwood", height: NU8 + 900 }, null, NU8), false);
});

test("review: a repeat of what the board shows goes straight on", () => {
  assert.equal(publishesWithoutReview({ pool: "ironwood", height: NU8 + 900 }, { pool: "ironwood", height: NU8 + 100 }, NU8), true);
  // Orchard to Ironwood is still "sends privately".
  assert.equal(publishesWithoutReview({ pool: "ironwood", height: NU8 - 10 }, { pool: "orchard", height: NU8 - 5000 }, NU8), true);
  assert.equal(publishesWithoutReview({ pool: "transparent", height: 100 }, { pool: "transparent", height: 50 }, null), true);
});

test("review: a flipped verdict waits, both ways", () => {
  assert.equal(publishesWithoutReview({ pool: "ironwood", height: NU8 + 900 }, { pool: "transparent", height: NU8 + 100 }, NU8), false);
  assert.equal(publishesWithoutReview({ pool: "transparent", height: NU8 + 900 }, { pool: "orchard", height: NU8 + 100 }, NU8), false);
});

test("review: the first result after an upgrade waits, later ones don't", () => {
  assert.equal(publishesWithoutReview({ pool: "ironwood", height: NU8 + 1 }, { pool: "orchard", height: NU8 - 1 }, NU8), false);
  assert.equal(publishesWithoutReview({ pool: "ironwood", height: NU8 + 2 }, { pool: "ironwood", height: NU8 + 1 }, NU8), true);
  // Without a known upgrade height, only the verdict matters.
  assert.equal(publishesWithoutReview({ pool: "ironwood", height: NU8 + 1 }, { pool: "orchard", height: NU8 - 1 }, null), true);
});
