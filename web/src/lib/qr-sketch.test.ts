import assert from "node:assert/strict";
import { test } from "node:test";
import { SKETCH_SIZE, qrSketch } from "./qr-sketch";

const key = (d: { x: number; y: number }) => `${d.x},${d.y}`;

test("the same seed draws the same dots; another seed draws different ones", () => {
  const a = qrSketch("55ddcebf-5df4-4513-b341-a07016299a03");
  const b = qrSketch("55ddcebf-5df4-4513-b341-a07016299a03");
  const c = qrSketch("another-test");
  assert.deepEqual(a, b);
  assert.notDeepEqual(
    a.filter((d) => !d.finder).map(key),
    c.filter((d) => !d.finder).map(key),
  );
});

test("every dot is on the grid and none is drawn twice", () => {
  const dots = qrSketch("grid");
  for (const d of dots) {
    assert.ok(d.x >= 0 && d.x < SKETCH_SIZE && d.y >= 0 && d.y < SKETCH_SIZE, key(d));
  }
  assert.equal(new Set(dots.map(key)).size, dots.length);
});

test("three finder squares sit in the usual corners, with a clear ring around each", () => {
  const dots = qrSketch("finders");
  const on = new Set(dots.map(key));
  const finders = dots.filter((d) => d.finder);
  // Each finder is a 7 x 7 ring (24 modules) and a 3 x 3 core (9).
  assert.equal(finders.length, 3 * 33);
  for (const [ox, oy] of [
    [0, 0],
    [SKETCH_SIZE - 7, 0],
    [0, SKETCH_SIZE - 7],
  ]) {
    assert.ok(on.has(`${ox},${oy}`) && on.has(`${ox + 6},${oy + 6}`) && on.has(`${ox + 3},${oy + 3}`));
    // The light ring inside the square.
    assert.ok(!on.has(`${ox + 1},${oy + 1}`) && !on.has(`${ox + 5},${oy + 1}`));
    // The separator just outside it stays empty.
    for (let i = -1; i <= 7; i++) {
      for (const [x, y] of [
        [ox + i, oy - 1],
        [ox + i, oy + 7],
        [ox - 1, oy + i],
        [ox + 7, oy + i],
      ]) {
        assert.ok(!on.has(`${x},${y}`), `separator ${x},${y}`);
      }
    }
  }
  // No finder in the bottom right corner, as on a real QR.
  assert.ok(!dots.some((d) => d.finder && d.x > SKETCH_SIZE - 8 && d.y > SKETCH_SIZE - 8));
});

test("the noise fills roughly half of the free modules", () => {
  const noise = qrSketch("density").filter((d) => !d.finder).length;
  assert.ok(noise > 60 && noise < 150, String(noise));
});
