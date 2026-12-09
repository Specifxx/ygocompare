import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import merge from "../data/redirects/tcgprices.json";
import fs from "node:fs";
import { mappedUrl, mergedUrl } from "@/lib/merged";

// YGO Compare merged into TCG Prices (owner, 2026-12-09; DECISIONS.md): every page 301s, in one hop, to its twin on
// tcgprices.app; the endpoints the network still reads (the price-alert feed, the eBay deletion hook, robots, the sitemap,
// the emailed alert and sign-in links) stay on this host.
const NEXT_CONFIG = path.join(process.cwd(), "next.config.js");
type Rule = { source: string; destination: string; statusCode?: number };
const rules = async (): Promise<Rule[]> => ((await import(NEXT_CONFIG)).default as { redirects: () => Promise<Rule[]> }).redirects();
const PATHS = merge.paths as Record<string, string>;

test("the frozen map covers every product, each to a TCG Prices path", () => {
  assert.equal(merge.host, "https://tcgprices.app");
  assert.ok(Object.keys(PATHS).length >= 1500);
  for (const [from, to] of Object.entries(PATHS)) {
    assert.ok(from.startsWith("/") && to.startsWith("/"), from);
    assert.doesNotMatch(to, /ygocompare/);
  }
  assert.equal(PATHS["/"], "/games/yugioh");
  assert.equal(PATHS["/sealed"], "/games/yugioh");
  assert.equal(PATHS["/blog/how-to-spot-fake-yu-gi-oh-cards"], "/blog/how-to-spot-fake-yu-gi-oh-cards");
});

test("every mapped page and every other path 301s to tcgprices.app; the kept endpoints stay", async () => {
  const all = await rules();
  for (const r of all) {
    assert.equal(r.statusCode, 301, r.source);
    assert.ok(r.destination.startsWith("https://tcgprices.app/"), `${r.source} -> ${r.destination}`);
  }
  const bySource = new Map(all.map((r) => [r.source, r.destination]));
  for (const [from, to] of Object.entries(PATHS)) if (!from.startsWith("/card/")) assert.equal(bySource.get(from), `https://tcgprices.app${to}`, from);
  // Vercel refuses a deployment with too many routes (redirects, rewrites and headers together); the map's /card/ entries
  // stay out of this list and the card page serves them from the same map.
  assert.ok(all.length < 900, `${all.length} redirect rules`);
  assert.ok(!all.some((r) => r.source.startsWith("/card/")), "no /card/ rule: the card page redirects those");
  const rest = all.at(-1)!;
  assert.equal(rest.destination, "https://tcgprices.app/:path");
  const body = rest.source.match(/^\/:path\((.*)\)$/)![1];
  const re = new RegExp(`^${body}$`);
  for (const p of ["stores", "tools/deal-finder", "about", "embed/card/x", "llms.txt", "hot-100"]) assert.ok(re.test(p), p);
  for (const p of ["card/some-old-single", "api/ebay/account-deletion", "alert-feed.json", "robots.txt", "sitemap.xml", "go", "_next/static/x.js", "account-service/alerts/confirm", "account/verify"]) assert.ok(!re.test(p), p);
});

test("the card page sends every product, retired single and set fallback through the same map", () => {
  const page = fs.readFileSync("src/app/card/[slug]/page.tsx", "utf8");
  assert.match(page, /mappedUrl\(`\/card\/\$\{params\.slug\}`\)/);
  assert.equal(mappedUrl("/card/not-a-product"), null);
  for (const from of Object.keys(PATHS)) if (from.startsWith("/card/")) assert.equal(mappedUrl(from), `https://tcgprices.app${PATHS[from]}`);
  assert.equal(mergedUrl("/sealed?x=1"), "https://tcgprices.app/games/yugioh");
  assert.equal(mergedUrl("/stores"), "https://tcgprices.app/stores");
});
