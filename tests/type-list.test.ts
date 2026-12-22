// A sealed type's releases in order (lib/type-list.ts, components/TypeList.tsx; 2026-12-22): one row a release, newest first, each with a
// price the page can stand behind, and answers written from the same rows.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { TypeInOrder } from "../src/components/TypeList";
import { afterFreeze } from "../src/lib/after-freeze";
import { products, setById } from "../src/lib/data";
import { sealedHubs } from "../src/lib/hubs";
import type { Offer, Product } from "../src/lib/site-types";
import { cheapestUsStore, typeFaq, typeReleases, type Release } from "../src/lib/type-list";

(globalThis as Record<string, unknown>).React = React; // the components' JSX, under tsx's classic runtime
const TODAY = "2026-12-22";
const offer = (o: Partial<Offer>): Offer => ({ source: "shop", market: "US", currency: "USD", cents: 5000, inStock: true, url: "https://x.example", title: "x", ...o });
const hub = (slug: string) => sealedHubs().find((h) => h.slug === slug)!;
/** Real sets, with only the products a case needs: names are what the grouping reads. */
const SETS = [...new Set(products().filter((p) => p.sealedType === "Structure Deck").map((p) => p.setId))];
const p = (id: number, name: string, setId = SETS[0], sealedType = "Structure Deck") => ({ id: -id, slug: `p${id}`, name, setId, kind: "sealed", sealedType }) as unknown as Product;

test("the store price is a US store's, in stock: never eBay, Amazon, TCGplayer, a stale row, or a pre-order once the release is out", () => {
  const rows = [offer({ source: "ebay", cents: 1 }), offer({ source: "amazon", cents: 2 }), offer({ source: "tcgplayer", cents: 3 }), offer({ cents: 4, stale: true }), offer({ cents: 5, inStock: false }), offer({ market: "UK", currency: "GBP", cents: 6 }), offer({ source: "early", cents: 7, preorder: true }), offer({ source: "a", cents: 9 }), offer({ source: "b", cents: 8 })];
  assert.equal(cheapestUsStore(rows, false)?.source, "b");
  assert.equal(cheapestUsStore(rows, true)?.source, "early");
  assert.equal(cheapestUsStore([], false), null);
});

test("a release is one row: its editions together, its display and special set left out, and two different decks named by their set", () => {
  const set = setById(SETS[0])!;
  const one = typeReleases([p(1, "Cyber Strike Structure Deck [1st Edition]"), p(2, "Cyber Strike Structure Deck - Unlimited Edition"), p(3, "Cyber Strike Structure Deck Display [1st Edition]"), p(4, "Cyber Strike Structure Deck - Special Set")], TODAY);
  assert.deepEqual(one.map((r) => [r.name, r.href, r.products.length]), [["Cyber Strike Structure Deck", `/sets/${set.slug}`, 2]]);
  assert.deepEqual(typeReleases([p(1, "Soulburner Structure Deck"), p(2, "Soulburner Structure Deck Display")], TODAY).map((r) => [r.name, r.href]), [["Soulburner Structure Deck", "/card/p1"]]);
  assert.equal(typeReleases([p(1, "Yugi Structure Deck"), p(2, "Kaiba Structure Deck")], TODAY)[0].name, set.name);
  // Where a display is all there is, it is named as one.
  assert.equal(typeReleases([p(1, "Raging Battle - Special Edition Display Box", SETS[0], "Special Edition")], TODAY)[0].name, "Raging Battle - Special Edition Display Box");
});

test("what is only filed under a type is not a release of it: decks by the box, a pack out of a tin", () => {
  assert.deepEqual(typeReleases([p(1, "Joey/Pegasus Starter Deck Display [1st Edition]", SETS[0], "Booster Box"), p(2, "2020 Tin of Lost Memories Mega Pack", SETS[1], "Tin")], TODAY), []);
  assert.deepEqual(typeReleases([p(1, "2025 Mega-Pack Tin", SETS[0], "Tin"), p(2, "Premium Gold Display", SETS[1], "Booster Box")], TODAY).map((r) => r.name).sort(), ["2025 Mega-Pack Tin", "Premium Gold Display"]);
});

test("every type page lists its releases newest first, each once, linking to a page that exists", () => {
  for (const h of sealedHubs()) {
    const rows = typeReleases(h.items, TODAY);
    assert.deepEqual(rows.map((r) => r.on), rows.map((r) => r.on).sort().reverse(), h.slug);
    assert.equal(new Set(rows.flatMap((r) => r.products.map((x) => x.setId))).size, rows.length, h.slug);
    for (const r of rows) {
      assert.match(r.href, r.products.length === 1 ? /^\/card\/./ : /^\/sets\/./, r.name);
      assert.doesNotMatch(r.name, /\[(?:1st|unlimited) edition\]$/i);
      assert.doesNotMatch(r.name, /promotional/i);
    }
  }
});

test("the answers name real releases on their dates, a store and its price, and count only what is out", () => {
  const rows = typeReleases(hub("structure-deck").items, TODAY);
  const out = rows.filter((r) => !r.upcoming);
  const faq = typeFaq("structure-deck", rows, "22 December 2026");
  assert.equal(faq[0].q, "What is the newest Yu-Gi-Oh! structure deck?");
  assert.ok(faq[0].a.startsWith(`${out[0].name}, released `), faq[0].a);
  assert.ok(faq[1].a.startsWith(`We list ${out.length} releases, from `), faq[1].a);
  for (const h of sealedHubs()) for (const f of typeFaq(h.slug, typeReleases(h.items, TODAY), "22 December 2026")) {
    assert.doesNotMatch(f.a, /undefined|NaN|null|\$0\.00|eBay|Amazon|\.\./, `${h.slug}: ${f.a}`);
    if (/in stock/.test(f.q)) assert.match(f.a, /^At US stores on 22 December 2026, the ones people look at most: .+, (?:from )?\$[\d,.]+ at \S/);
  }
  // A type we only file under a name ("Decks" holds no structure deck) is never counted for anyone.
  for (const slug of ["collection", "deck", "case", "special-edition"]) assert.deepEqual(typeFaq(slug, rows), [], slug);
});

test("the table: a phone reads TCGplayer's name beside its price, the older releases wait behind a tap, and a long list points to /sets", () => {
  const router = { push() {}, replace() {}, refresh() {}, prefetch() {}, back() {}, forward() {} };
  const draw = (slug: string, releases: Release[]) => renderToStaticMarkup(React.createElement(AppRouterContext.Provider, { value: router as never }, React.createElement(TypeInOrder, { hub: hub(slug), releases })));
  const rows = typeReleases(hub("structure-deck").items, TODAY);
  const html = draw("structure-deck", rows);
  assert.equal((html.match(/<tr><td>/g) ?? []).length, Math.min(rows.length, 60));
  assert.match(html, /<h2 id="in-order-h"[^>]*>Yu-Gi-Oh! structure decks in release order<\/h2>/);
  assert.match(html, /<td data-label="TCGplayer">/);
  assert.match(html, new RegExp(`<summary[^>]*>Show ${Math.min(rows.length, 60) - 12} older releases</summary>`));
  assert.doesNotMatch(html, /every set in order/);
  const boxes = typeReleases(hub("booster-box").items, TODAY);
  assert.ok(boxes.length > 60);
  assert.match(draw("booster-box", boxes), new RegExp(`The 60 newest of ${boxes.length}; <a[^>]*href="/sets"[^>]*>every set in order</a>\\.`));
});

test("none of it shows before Google's freeze ends: the lists, the sale links and the widgets link all wait for the same day", () => {
  assert.equal(afterFreeze("2026-12-25"), false);
  assert.equal(afterFreeze("2026-12-26"), true);
  assert.equal(afterFreeze("2027-02-01"), true);
  for (const f of ["src/app/sealed/[type]/page.tsx", "src/app/tools/deal-finder/page.tsx", "src/app/about/page.tsx"]) assert.match(readFileSync(f, "utf8"), /afterFreeze\(\)/, f);
});
