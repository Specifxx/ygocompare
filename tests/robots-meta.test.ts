// Pages held back because of Google alone (lib/robots-meta.ts, lib/index-asks.ts; DECISIONS.md, 2026-12-22): Google's answer is what it
// was, to the page; Bing, ChatGPT and the rest may list a product two stores can be compared on.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import sitemap from "@/app/sitemap";
import { products, summaryOf } from "@/lib/data";
import { sealedSets } from "@/lib/hubs";
import { productAsksIndex, productListing, setListing, setPageAsksIndex } from "@/lib/index-asks";
import { robotsFor } from "@/lib/robots-meta";
import { SITE_URL } from "@/lib/site";

test("three answers, and a page every engine may list says nothing of its own", () => {
  assert.deepEqual(robotsFor("everyone"), {}, "the layout's own robots stand, large photo previews with them");
  assert.deepEqual(robotsFor("nobody"), { robots: { index: false, follow: true } });
  const only = robotsFor("not-google") as { robots: { index: boolean; follow: boolean; googleBot: Record<string, unknown> } };
  assert.equal(only.robots.index, true);
  assert.equal(only.robots.follow, true);
  assert.equal(only.robots.googleBot.index, false, "Google keeps the noindex it had");
  assert.equal(only.robots.googleBot.follow, true);
});

test("Google's list did not move by one page: it may list exactly what asked for it before, and the sitemap holds nothing else", () => {
  for (const p of products()) assert.equal(productListing(p) === "everyone", productAsksIndex(p), p.slug);
  for (const s of sealedSets()) assert.equal(setListing(s) === "everyone", setPageAsksIndex(s), s.slug);
  const listed = new Set(sitemap().map((e) => e.url));
  for (const p of products()) if (productListing(p) !== "everyone") assert.ok(!listed.has(`${SITE_URL}/card/${p.slug}`), p.slug);
});

test("the others get a page only when it compares something: two stores, and never a pack insert", () => {
  const open = products().filter((p) => productListing(p) === "not-google");
  assert.ok(open.length > 50, `${open.length} product pages`);
  for (const p of open) assert.ok(p.kind === "sealed" && p.sealedType !== "Insert" && summaryOf(p.id).listedSources >= 2, p.slug);
  for (const s of sealedSets().filter((s) => setListing(s) === "not-google")) assert.ok(products().filter((p) => p.setId === s.id && productListing(p) !== "nobody").length >= 2, s.slug);
});

test("both pages take the answer from here", () => {
  assert.match(readFileSync("src/app/card/[slug]/page.tsx", "utf8"), /\.\.\.robotsFor\(productListing\(p\)\)/);
  assert.match(readFileSync("src/app/sets/[slug]/page.tsx", "utf8"), /\.\.\.robotsFor\(setListing\(s\w*\)\)/);
});
