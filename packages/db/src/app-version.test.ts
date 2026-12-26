import { test } from "node:test";
import assert from "node:assert/strict";
import { APP_VERSION_HTML_PATTERN, APP_VERSION_MAX, APP_VERSION_SQL_PATTERN, checkAppVersion, parseAppVersion } from "./app-version";

const GOOD = ["0.53.4, Android", "2.3.0, Chrome extension", "0.5.9, Chrome extension", "2.114.115, Android", "v1.2 (beta) iOS", "Zodl 3_1+2", "7"];
const BAD = [
  "https://evil.example/x",
  "evil.example/path",
  "1.0 <script>alert(1)</script>",
  "1.0\"; drop table tests; --",
  "1.0 'quoted'",
  "see: this",
  "1.0 @handle",
  "1.0 #tag",
  " ",
  ".hidden",
  "-1",
  "1.0\u202e",
  "1.0 émoji",
  "x".repeat(APP_VERSION_MAX + 1),
];

test("app version: real versions pass and come back tidied", () => {
  for (const v of GOOD) assert.deepEqual(checkAppVersion(v), { ok: true, value: v }, v);
  assert.equal(parseAppVersion("  0.53.4,   Android \n"), "0.53.4, Android");
  assert.equal(parseAppVersion("x".repeat(APP_VERSION_MAX)), "x".repeat(APP_VERSION_MAX));
});

test("app version: empty means not given", () => {
  for (const v of ["", "   ", "\n\t", null, undefined]) assert.deepEqual(checkAppVersion(v), { ok: true, value: null });
});

test("app version: links, markup, quotes and odd characters are refused", () => {
  for (const v of BAD.filter((b) => b.trim())) {
    const r = checkAppVersion(v);
    assert.equal(r.ok, false, v);
    assert.equal(parseAppVersion(v), null, v);
  }
  assert.equal(checkAppVersion(42).ok, false);
  assert.equal(checkAppVersion({}).ok, false);
});

test("app version: the form pattern and the database pattern agree with the rule", () => {
  // Browsers compile <input pattern> with the "v" flag and anchor it to the whole value.
  const html = new RegExp(`^(?:${APP_VERSION_HTML_PATTERN})$`, "v");
  const sql = new RegExp(APP_VERSION_SQL_PATTERN);
  for (const v of GOOD) {
    assert.ok(html.test(v), `form pattern refuses ${v}`);
    assert.ok(sql.test(v), `database pattern refuses ${v}`);
  }
  for (const v of BAD.filter((b) => b.trim())) {
    assert.ok(!html.test(v), `form pattern accepts ${v}`);
    assert.ok(!sql.test(v), `database pattern accepts ${v}`);
  }
  // The form lets stray spaces around the value through; the server trims them before saving.
  assert.ok(html.test("  0.53.4, Android  "));
  assert.equal(parseAppVersion("  0.53.4, Android  "), "0.53.4, Android");
  assert.ok(sql.test(parseAppVersion("  0.53.4, Android  ")!));
});
