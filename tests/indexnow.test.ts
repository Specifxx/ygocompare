// The Bing ping (scripts/indexnow-submit.ts, scripts/wait-release.sh; DECISIONS.md, 2026-12-22): every page once, again when it says
// something new, and never before the release is live.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { changed, cheapestUsStore, fingerprint, MAX_URLS, pages, pick, productWords } from "../scripts/indexnow-submit";
import sitemap from "@/app/sitemap";
import { products } from "@/lib/data";
import { sealedSets } from "@/lib/hubs";
import { productListing, setListing } from "@/lib/index-asks";
import { SITE_URL } from "@/lib/site";
import type { Offer } from "@/lib/site-types";

test("a page is news when it was never sent, moved 5% or more, or says something else", () => {
  assert.equal(changed(undefined, null), true, "never sent");
  assert.equal(changed(1000, 1049), false, "4.9%");
  assert.equal(changed(1000, 1050), true, "5%");
  assert.equal(changed(1000, 950), true, "5% down");
  assert.equal(changed(1000, null), false, "sold out: the page is still there, and is sent again when a new price comes");
  assert.equal(changed(null, 1000), true, "its first price");
  assert.equal(changed("a1", "a1"), false, "the same words");
  assert.equal(changed("a1", "b2"), true, "other words");
  assert.equal(changed(null, null), false, "nothing to compare: once");
});

test("a run is capped: lists, sets and guides first, then products, dearest first", () => {
  const c = Array.from({ length: MAX_URLS + 50 }, (_, i) => ({ url: `u/${i}`, is: i + 1 }));
  const got = pick([...c, { url: "u/set", is: "a1" }, { url: "u/about", is: null }], {});
  assert.equal(got.length, MAX_URLS);
  assert.deepEqual(got.slice(0, 2), ["u/set", `u/${MAX_URLS + 49}`]);
  assert.equal(pick([{ url: "u/a", is: 1000 }], { "u/a": 1000 }).length, 0);
});

test("a product is compared by a US store's own dollars, never a paid row's", () => {
  const o = (source: string, cents: number, extra: Partial<Offer> = {}) => ({ source, market: "US", currency: "USD", cents, inStock: true, url: "", title: "", ...extra }) as Offer;
  assert.equal(cheapestUsStore([o("ebay", 100), o("tcgplayer", 90), o("a", 60, { inStock: false }), o("b", 50, { market: "UK", currency: "GBP" }), o("c", 4099), o("d", 4299)]), 4099);
  assert.equal(cheapestUsStore([o("ebay", 100)]), null);
});

test("the list is the sitemap and the pages held back from Google alone, each once; nothing noindex for everyone", () => {
  const all = pages();
  const is = new Map(all.map((p) => [p.url.slice(SITE_URL.length) || "/", p.is]));
  assert.equal(is.size, all.length, "no address twice");
  const listed = new Set(sitemap().map((e) => e.url));
  for (const url of listed) assert.ok(all.some((p) => p.url === url), `${url} is in the sitemap`);
  const extra = new Set([
    ...products().filter((p) => productListing(p) === "not-google").map((p) => `${SITE_URL}/card/${p.slug}`),
    ...sealedSets().filter((s) => setListing(s) === "not-google").map((s) => `${SITE_URL}/sets/${s.slug}`),
  ]);
  for (const url of extra) assert.ok(!listed.has(url), `${url}: Google's sitemap never lists a page Google may not list`);
  assert.deepEqual(all.filter((p) => !listed.has(p.url)).map((p) => p.url).sort(), [...extra].sort());
  for (const p of products()) if (productListing(p) === "nobody") assert.ok(!is.has(`/card/${p.slug}`) || listed.has(`${SITE_URL}/card/${p.slug}`), p.slug);
  for (const [p, v] of is) if (/^\/(sets|preorders|sealed)(\/|$)|^\/blog\//.test(p)) assert.equal(typeof v, "string", `${p} is compared by its words`);
  assert.ok([...is.keys()].some((p) => p.startsWith("/sets/")) && products().some((p) => typeof is.get(`/card/${p.slug}`) === "number"));
  assert.deepEqual(pages(), all, "the same data says the same thing: nothing is sent twice for it");
});

test("a line that only grew a day older is the same line, and the product sentence has a fingerprint of its own", () => {
  assert.match(productWords(), /^[0-9a-f]{8}$/);
  assert.notEqual(fingerprint("Booster Box $40.99 at A"), fingerprint("Booster Box $40.99 at B"));
  assert.match(readFileSync("scripts/indexnow-submit.ts", "utf8"), /setAnswer\(\{ \.\.\.setAnswerInput\(s\), day: null \}, "US"\)/);
});

test("the ping waits for the release, and keeps its record", () => {
  const wf = readFileSync(".github/workflows/refresh-prices.yml", "utf8");
  const at = ["statuses: read", "name: Commit data", "run: bash scripts/wait-release.sh", "steps.live.outcome == 'success'", "run: npx tsx scripts/indexnow-submit.ts", "name: Commit IndexNow state"].map((x) => wf.indexOf(x));
  assert.ok(at.every((x) => x > 0) && at.every((x, i) => !i || x > at[i - 1]), "commit, wait, ping only when live, keep the record");
  const step = wf.slice(wf.indexOf("name: Commit IndexNow state"));
  assert.ok(step.indexOf("[ -f data/state/indexnow.json ] || exit 0") > 0 && step.indexOf("[ -f data/state/indexnow.json ] || exit 0") < step.indexOf("git add data/state/indexnow.json"));
  assert.doesNotMatch(step, /\[deploy\]/, "the record never releases the site");
});
