import { test } from "node:test";
import assert from "node:assert/strict";
import { activeSection } from "./active-section";

// A long page: headings at 300, 1300, 2300 and 3300 px from the top of the page.
const LONG = [300, 1300, 2300, 3300];
const tops = (page: number[], scrollY: number) => page.map((p) => p - scrollY);

test("active section: the first one before any heading reaches the line", () => {
  assert.equal(activeSection(tops(LONG, 0), 140, 0, 5000), 0);
});

test("active section: the last heading past the line", () => {
  assert.equal(activeSection(tops(LONG, 2200), 140, 2200, 5000), 2);
  assert.equal(activeSection(tops(LONG, 2100), 140, 2100, 5000), 1);
});

test("active section: short sections at the end each get a turn, the last at the bottom", () => {
  // Can scroll only to 2000: headings at 2300 and 2600 never reach the line (140).
  const page = [300, 1300, 2300, 2600];
  const seen = new Set<number>();
  for (let y = 0; y <= 2000; y += 20) seen.add(activeSection(tops(page, y), 140, y, 2000));
  assert.deepEqual([...seen], [0, 1, 2, 3]);
  assert.equal(activeSection(tops(page, 2000), 140, 2000, 2000), 3);
});

test("active section: a page that can't scroll marks the last, and none without sections", () => {
  assert.equal(activeSection([100, 300], 140, 0, 0), 1);
  assert.equal(activeSection([], 140, 0, 0), -1);
});
