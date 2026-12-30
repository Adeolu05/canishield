import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import * as cards from "./cards";
import { headlineFor, serviceLine, themeForTone, wallOrder, type WallTile } from "./cards";

const APP = join(process.cwd(), "src", "app");
const pages = (readdirSync(APP, { recursive: true }) as string[]).map((p) => p.replaceAll("\\", "/")).filter((p) => /(^|\/)page\.tsx$/.test(p)).map((p) => dirname(p));

// The home card is for the board only. These may borrow a parent's card, on purpose.
const BORROWS = new Set([
  "(board)", // the board itself: app/opengraph-image.tsx
  "testnet/(board)", // testnet/opengraph-image.tsx
  "testnet/test/(form)",
  "testnet/test/deposit",
  "testnet/test/deposit/[id]",
  "test/deposit/[id]", // a private check in progress: the deposit form's card
  "report/outcome/thanks",
  "report/form-check", // maintainer only
]);

test("cards: every page has its own link-preview card, or is on the short list that borrows one", () => {
  assert.ok(pages.length > 20);
  for (const p of pages) {
    const own = existsSync(join(APP, p, "opengraph-image.tsx")) || /\/card\?f=wide/.test(readFileSync(join(APP, p, "page.tsx"), "utf8"));
    assert.equal(own, !BORROWS.has(p), p);
  }
});

test("cards: no page points back at the home card", () => {
  for (const p of pages) assert.doesNotMatch(readFileSync(join(APP, p, "page.tsx"), "utf8"), /["']\/opengraph-image["']/, p);
});

test("cards: every fixed card renders to a PNG", async () => {
  const { supportCard, statusCard, aboutCard, developersCard, privacyCard, termsCard, testCard, depositCard, outcomeCard } = cards;
  for (const draw of [supportCard, statusCard, aboutCard, developersCard, privacyCard, termsCard, () => testCard(), () => testCard("testnet"), depositCard, outcomeCard]) {
    const png = Buffer.from(await (await draw()).arrayBuffer());
    assert.equal(png.subarray(1, 4).toString(), "PNG");
    assert.ok(png.length > 10_000);
  }
});

test("cards: the board card draws with a full board, a short one and an empty one", async () => {
  const slugs = ["zodl", "zingo", "vizor", "edge", "gemini", "binance", "okx", "kraken", "kucoin", "mexc", "gate", "ledger", "trezor"];
  for (const n of [slugs.length, 4, 1, 0]) {
    const tiles = slugs.slice(0, n).map((slug): WallTile => ({ slug, verdict: "ironwood" }));
    const png = Buffer.from(await (await cards.boardCard({ network: "testnet", tiles, proven: n, total: n })).arrayBuffer());
    assert.equal(png.subarray(1, 4).toString(), "PNG", String(n));
  }
});

test("cards: the logo wall puts tested services first and never drops or repeats one", () => {
  const all: WallTile[] = [
    ...["a", "b", "c", "d"].map((slug): WallTile => ({ slug, verdict: "ironwood" })),
    ...["e", "f"].map((slug): WallTile => ({ slug, verdict: "rejected" })),
    ...["g", "h", "i"].map((slug): WallTile => ({ slug, verdict: "untested" })),
  ];
  const six = wallOrder(all, 6);
  assert.deepEqual(six.map((s) => s.slug).sort(), ["a", "b", "c", "d", "e", "f"]);
  // Verdicts are mixed, not grouped.
  assert.notDeepEqual(six.map((s) => s.verdict), [...six.map((s) => s.verdict)].sort());
  assert.equal(new Set(wallOrder(all, 20).map((s) => s.slug)).size, all.length);
});

test("cards: a verdict's colour follows its tone, and anything unknown stays neutral", () => {
  assert.equal(themeForTone("ok"), "mint");
  assert.equal(themeForTone("bad"), "rose");
  assert.equal(themeForTone("neutral"), "stone");
  assert.equal(themeForTone("whatever"), "stone");
});

test("cards: a service's headline never claims more than its verdict", () => {
  assert.match(headlineFor("ironwood", "mainnet").join(" "), /^Sends ZEC privately$/);
  assert.match(headlineFor("ironwood", "testnet").join(" "), /^Sends TAZ privately$/);
  for (const v of ["transparent_only", "rejected", "untested"] as const) assert.doesNotMatch(headlineFor(v, "mainnet").join(" "), /privately/, v);
});

test("cards: the line under a verdict is cut at a word and adds the newest deposit result", () => {
  assert.equal(serviceLine("reported Dec 24; no withdrawal verified yet", undefined), "Reported Dec 24; no withdrawal verified yet");
  assert.equal(serviceLine("reported Dec 24", "Credited"), "Reported Dec 24. Deposits: credited");
  assert.equal(serviceLine(undefined, undefined), undefined);
  const long = serviceLine(`one ${"word ".repeat(60)}`, undefined)!;
  assert.match(serviceLine(`one ${"word ".repeat(60)}`, "Credited")!, /word… Deposits: credited$/);
  assert.ok(long.length <= 98 && long.endsWith("word…"), long);
});
