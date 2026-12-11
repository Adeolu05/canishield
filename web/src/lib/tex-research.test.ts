// Cryppit's TEX table stays in step with its source file, and every row stays a
// source check: credited, dated and linked to pinned code, never a board result.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseTexTable } from "./tex-research-parse";
import { TEX_RESEARCH, TEX_ROWS } from "./tex-research";

const md = readFileSync(new URL(`../../../${TEX_RESEARCH.file}`, import.meta.url), "utf8");

test("the board's TEX rows match Cryppit's file exactly", () => {
  assert.deepEqual(TEX_ROWS, parseTexTable(md));
});

test("29 rows: 18 pay, 1 partly, 10 refuse", () => {
  const count = (r: string) => TEX_ROWS.filter((x) => x.result === r).length;
  assert.equal(TEX_ROWS.length, 29);
  assert.deepEqual([count("pays"), count("partly"), count("refuses")], [18, 1, 10]);
});

test("every row was checked on the labelled date", () => {
  for (const r of TEX_ROWS) assert.equal(r.checked, TEX_RESEARCH.checkedOn, r.name);
  assert.equal(TEX_RESEARCH.label, "Source-checked by Cryppit, 11 Dec 2026");
});

test("every source is an https GitHub link, so no row can carry another kind of URL", () => {
  for (const r of TEX_ROWS) {
    const u = new URL(r.source.url);
    assert.equal(u.protocol, "https:", r.name);
    assert.equal(u.hostname, "github.com", r.name);
  }
});

test("Cryppit's 11 Dec changes: Keystone partly, Zipher refuses", () => {
  const by = (n: string) => TEX_ROWS.find((r) => r.name === n)?.result;
  assert.equal(by("Keystone 3 Pro"), "partly");
  assert.equal(by("Zipher"), "refuses");
});

test("the parser rejects a row it cannot read instead of guessing", () => {
  const head = "| Wallet / Product | Type | Pays tex1 | Checked | Evidence | Notes | Source |\n|---|---|---|---|---|---|---|\n";
  assert.throws(() => parseTexTable(`${head}| **X** | t | ? | 2026-12-11 | Code | n | [Code](https://github.com/a) |`), /Unknown mark/);
  assert.throws(() => parseTexTable(`${head}| **X** | t | ✅ | 2026-12-11 | Code | n | see repo |`), /one link/);
  assert.throws(() => parseTexTable("no table"), /header not found/);
});
