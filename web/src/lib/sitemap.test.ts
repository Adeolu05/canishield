import { test } from "node:test";
import assert from "node:assert/strict";
import { DISALLOW, PREVIEW_BOTS, PREVIEW_DISALLOW, buildRobots, buildSitemap } from "./sitemap";

const SITE = "https://canishield.app";
const NOW = new Date("2026-11-16T12:00:00Z");

test("sitemap: main pages, then every service page, with no duplicates or odd slugs", () => {
  const map = buildSitemap(SITE, ["kraken", "binance", "binance", "../etc", "Bad Slug"], ["zingo"], NOW);
  const urls = map.map((e) => e.url);
  assert.deepEqual(urls.slice(0, 12), [
    SITE,
    `${SITE}/status`,
    `${SITE}/nu8`,
    `${SITE}/sapling`,
    `${SITE}/nu7`,
    `${SITE}/report/outcome`,
    `${SITE}/testnet`,
    `${SITE}/about`,
    `${SITE}/developers`,
    `${SITE}/support`,
    `${SITE}/privacy`,
    `${SITE}/terms`,
  ]);
  assert.deepEqual(urls.slice(12), [`${SITE}/services/binance`, `${SITE}/services/kraken`, `${SITE}/testnet/services/zingo`]);
  assert.equal(map[0].priority, 1);
});

test("sitemap: still lists the main pages when the database gives nothing", () => {
  assert.equal(buildSitemap(SITE, [], [], NOW).length, 12);
});

test("robots: open site, single tests and raw evidence kept out, sitemap linked", () => {
  const r = buildRobots(SITE);
  const rules = Array.isArray(r.rules) ? r.rules : [r.rules];
  assert.deepEqual(rules[0], { userAgent: "*", allow: "/", disallow: DISALLOW });
  assert.equal(r.sitemap, `${SITE}/sitemap.xml`);
  for (const path of ["/test/", "/testnet/test/", "/api/evidence/"]) assert.ok(DISALLOW.includes(path), path);
  for (const open of ["/services/", "/status", "/api/results.json"]) assert.ok(!DISALLOW.some((d) => open.startsWith(d)), open);
});

// robots.txt the way Google's spec (and X's crawler) reads it: the group that
// names the crawler wins over "*", and inside a group the longest matching rule wins.
function allowed(r: ReturnType<typeof buildRobots>, agent: string, path: string): boolean {
  const rules = Array.isArray(r.rules) ? r.rules : [r.rules];
  const names = (u: string | string[] | undefined) => (Array.isArray(u) ? u : [u ?? "*"]);
  const group = rules.find((g) => names(g.userAgent).some((n) => n !== "*" && agent.toLowerCase().includes(n.toLowerCase()))) ?? rules.find((g) => names(g.userAgent).includes("*"));
  if (!group) return true;
  const list = (v: string | string[] | undefined) => (v == null ? [] : Array.isArray(v) ? v : [v]);
  const best = (v: string[]) => Math.max(-1, ...v.filter((p) => path.startsWith(p)).map((p) => p.length));
  return best(list(group.allow)) >= best(list(group.disallow));
}

test("robots: preview crawlers may read a receipt, search engines may not", () => {
  const r = buildRobots(SITE);
  const receipt = "/test/55ddcebf-5df4-4513-b341-a07016299a03";
  for (const bot of ["Twitterbot/1.0", "facebookexternalhit/1.1", "LinkedInBot/1.0", "Slackbot-LinkExpanding 1.0", "Discordbot/2.0", "TelegramBot (like TwitterBot)", "WhatsApp/2.23"]) {
    assert.equal(allowed(r, bot, receipt), true, bot);
    assert.equal(allowed(r, bot, `/testnet${receipt}`), true, bot);
  }
  for (const bot of ["Googlebot/2.1", "bingbot/2.0", "GPTBot/1.0", "SomeOtherCrawler"]) {
    assert.equal(allowed(r, bot, receipt), false, bot);
    assert.equal(allowed(r, bot, `/testnet${receipt}`), false, bot);
  }
});

test("robots: preview crawlers keep every other rule", () => {
  const r = buildRobots(SITE);
  for (const path of ["/test/deposit/abc", "/testnet/test/deposit/abc", "/report/form-check", "/report/outcome/thanks", "/api/evidence/x.png"]) {
    assert.equal(allowed(r, "Twitterbot/1.0", path), false, path);
  }
  for (const path of ["/", "/services/zingo", "/status", "/api/results.json", "/test/deposit", "/test/deposit/opengraph-image"]) assert.equal(allowed(r, "Twitterbot/1.0", path), true, path);
  // Nothing a preview crawler is refused is open to everyone else, and no search engine is on the list.
  for (const p of DISALLOW) assert.ok(p === "/test/" || p === "/testnet/test/" || PREVIEW_DISALLOW.includes(p), p);
  for (const bot of PREVIEW_BOTS) assert.ok(!/google|bing|yandex|baidu|duckduck|gpt|claude|perplexity/i.test(bot), bot);
});
