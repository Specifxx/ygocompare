// The first line under a page's heading (lib/answer-lines.ts, lib/home-line.ts, components/AnswerLine.tsx; owner, 2026-12-22, AEO). Free
// ChatGPT answers from the title and about 200 characters from the heading on, so the price, the store, the day and our name stand
// there, and only real ones.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AnswerLine, AnswerParts } from "@/components/AnswerLine";
import { backedLow, beatsAnswer, byMarket, dealAnswer, moversAnswer, preordersAnswer, productAnswer, saleAnswer, setAnswer, setsAnswer, wantedAnswer, withoutSet, type AnswerProduct, type SetInput, type WantedProduct } from "@/lib/answer-lines";
import { partsText } from "@/lib/answer-parts";
import { priceOf } from "@/lib/data";
import { dealLine, homeLine, saleDeals, saleLine, topDeal, typeLine } from "@/lib/home-line";
import { sealedHubs } from "@/lib/hubs";
import { withGame } from "@/lib/preorders";
import { CURRENCY, type Market, type Offer, type Product } from "@/lib/site-types";
import { SITE } from "@/site.config";

(globalThis as Record<string, unknown>).React = React; // the components' JSX, under tsx's classic runtime
const DAY = "21 December 2026";
const US = SITE.name;
const SET = "Glorious Victors";
const G = withGame(SET);
const o = (source: string, cents: number, market: Market = "US", extra: Partial<Offer> = {}): Offer => ({ source, market, currency: CURRENCY[market], cents, inStock: true, url: "", title: "", ...extra });
const names: Record<string, string> = { a: "Shop A ", b: "Shop B", co: "Wilson Trading Card Co.", tcgplayer: "TCGplayer", ebay: "eBay" };
const storeName = (x: Offer) => names[x.source] ?? x.source;
const p = (sealedType: string, offers: Offer[], name = `${SET} ${sealedType}`, refCents: number | null = 9999): AnswerProduct => ({ name, sealedType, refCents, offers });
const set = (products: AnswerProduct[], extra: Partial<SetInput> = {}): SetInput => ({ set: SET, upcoming: false, products, day: DAY, storeName, ...extra });
const line = (i: SetInput, market: Market = "US") => partsText(setAnswer(i, market));
/** Paid and marketplace rows, a stale one, a sold-out one and a pre-order: none may ever set a released set's price. */
const NEVER = [o("tcgplayer", 100), o("ebay", 90), o("amazon", 80), o("b", 70, "US", { stale: true }), o("b", 60, "US", { inStock: false }), o("b", 50, "US", { preorder: true })];

test("a set opens with its booster box and the next thing people ask for, each with its store, and who checked on which day", () => {
  const products = [
    p("Booster Pack", [o("a", 499)], `${SET} Booster Pack [1st Edition]`),
    p("Tin", [o("a", 2599)], `${SET} Tin`),
    p("Booster Box", [...NEVER, o("a", 4299), o("b", 4099)], `${SET} Booster Box [1st Edition]`),
    p("Booster Box", [o("a", 1997)], `${SET} Mini Box`),
  ];
  assert.equal(line(set(products)), `Cheapest ${G} prices in US stores, checked by ${US} on 21 December 2026: Booster Box [1st Edition] $40.99 at Shop B, Tin $25.99 at Shop A.`);
  // A check day we could not read is never guessed.
  assert.match(line(set(products, { day: null })), / today: Booster Box /);
});

test("each market reads its own stores in its own currency, and one with none says where it can be had", () => {
  const products = [p("Booster Box", [o("a", 4099), o("b", 3900, "UK"), o("b", 5000, "AU", { currency: "USD" })])];
  const lines = byMarket((m) => setAnswer(set(products), m));
  assert.equal(partsText(lines.UK!), `Cheapest ${G} prices in UK stores, checked by ${US} on 21 December 2026: Booster Box £39.00 at Shop B.`);
  // An Australian row priced in US dollars is not an Australian price, and a reader abroad is told whose dollars they are.
  assert.equal(partsText(lines.AU!), `${US} found no Australian store with ${G} in stock on 21 December 2026. In the US: Booster Box US$40.99 at Shop A. TCGplayer's market price: Booster Box US$99.99.`);
  assert.equal(line(set([p("Booster Box", [], undefined, null)]), "SG"), `${US} found no Singapore store with ${G} in stock on 21 December 2026.`);
  // To an American TCGplayer's price is a US price, so it answers first.
  assert.equal(line(set([p("Booster Box", NEVER)])), `TCGplayer's market price for ${G} on 21 December 2026: Booster Box $99.99. No US store ${US} checks has any of it in stock.`);
});

test("before release every row is a pre-order, whether or not the store says so", () => {
  const box = p("Booster Box", [o("a", 6500), o("b", 6000, "US", { preorder: true })]);
  assert.equal(line(set([box], { upcoming: true })), `Cheapest ${G} pre-orders in US stores, checked by ${US} on 21 December 2026: Booster Box $60.00 at Shop B.`);
  assert.match(line(set([p("Booster Box", [])], { upcoming: true })), /^TCGplayer's market price for .* No US store .* checks has any of it open for pre-order\.$/);
  assert.match(line(set([p("Booster Box", [], undefined, null)], { upcoming: true })), /found no US store with .* open for pre-order on /);
});

test("a set whose long name the heading has just said leaves it there, so the price is not pushed out of what an index keeps", () => {
  const long = "THE CHRONICLES DECK: The Fallen & The Virtuous (All-Foil Edition)";
  const heading = `${long} booster box & sealed prices`;
  const i = set([p("Deck", [o("a", 1600)], `${long} Deck`)], { set: long });
  assert.equal(partsText(setAnswer(i, "US", heading)), `Cheapest prices in US stores, checked by ${US} on 21 December 2026: Deck $16.00 at Shop A.`);
  assert.equal(partsText(setAnswer({ ...i, products: [p("Deck", [], `${long} Deck`)] }, "US", heading)), `TCGplayer's market price on 21 December 2026: Deck $99.99. No US store ${US} checks has any of it in stock.`);
  assert.ok(line(i).startsWith(`Cheapest ${withGame(long)} prices in US stores`), "alone, as in the page's questions, it is named");
  const short = set([p("Booster Box", [o("a", 4099)])]);
  assert.equal(partsText(setAnswer(short, "US", `${SET} booster box & sealed prices`)), line(short), "a short name is said again");
});

test("the pre-order hub names the soonest release a store here takes orders for", () => {
  const release = (name: string, offers: Offer[]): SetInput => set([p("Booster Box", offers, `${name} Booster Box`)], { set: name, upcoming: true });
  const list = [release("First Out", []), release("Second Out", [o("a", 15000)]), release("Third Out", [o("a", 9000), o("b", 11000, "UK")])];
  assert.match(partsText(preordersAnswer(list, "US")), /Second Out pre-orders in US stores, .*\$150\.00 at Shop A\.$/);
  assert.match(partsText(preordersAnswer(list, "UK")), /Third Out pre-orders in UK stores, .*£110\.00 at Shop B\.$/);
  assert.match(partsText(preordersAnswer(list, "SG")), /^\S.* found no Singapore store with .*First Out open for pre-order/);
  assert.deepEqual(preordersAnswer([], "US"), []);
});

test("a product keeps the words its set's name does not hold: the edition, the deck, a hyphen of the maker's", () => {
  assert.equal(withoutSet("Glorious Victors Booster Box [1st Edition]", SET), "Booster Box [1st Edition]");
  assert.equal(withoutSet("The Legend of Blue-Eyes White Dragon Booster Pack [Unlimited Edition]", "The Legend of Blue Eyes White Dragon"), "Booster Pack [Unlimited Edition]");
  assert.equal(withoutSet("Cyber Strike Structure Deck", "Structure Deck: Cyber Strike"), "Structure Deck");
  assert.equal(withoutSet("Structure Deck: Cyber Strike [1st Edition]", "Structure Deck: Cyber Strike"), "[1st Edition]");
  assert.equal(withoutSet("Glorious Victorsville Box", SET), "Glorious Victorsville Box");
  assert.equal(withoutSet("2025 Mega-Pack Tin", "Tin of Ancient Battles"), "2025 Mega-Pack Tin");
  assert.equal(withoutSet(SET, SET), "");
});

test("a deck that is its own set is named once, with its edition, and loose extras are never the answer", () => {
  const deck = "Structure Deck: Cyber Strike";
  const D = withGame(deck);
  assert.equal(line(set([p("Structure Deck", [o("a", 1299)], `${deck} [1st Edition]`)], { set: deck })), `Cheapest ${D} prices in US stores, checked by ${US} on 21 December 2026: Structure Deck [1st Edition] $12.99 at Shop A.`);
  // A promo filed as "Other" and "Case File Cards" filed as cases: neither is a booster box case.
  const loose = [p("Other", [o("a", 100)], "Promo Card"), p("Case", [o("a", 200)], `${SET} Case File Cards`), p("Case", [o("a", 48000)], `${SET} Booster Box Case [1st Edition]`)];
  assert.match(line(set(loose)), /: Booster Box Case \[1st Edition\] \$480\.00 at Shop A\.$/);
});

test("a store whose own name ends in a full stop ends the sentence with it", () => {
  assert.match(line(set([p("Booster Box", [o("co", 4099)])])), /at Wilson Trading Card Co\.$/);
  assert.match(line(set([p("Booster Box", [o("co", 4099)])]), "SG"), /at Wilson Trading Card Co\. TCGplayer's market price/);
  assert.match(line(set([p("Booster Box", [o("co", 4099)]), p("Booster Pack", [o("a", 499)])])), /at Wilson Trading Card Co\., Booster Pack \$4\.99 at Shop A\.$/);
});

test("the list of sets opens with the newest one that is out", () => {
  const newest = set([p("Booster Box", [o("a", 4099)])]);
  assert.equal(partsText(setsAnswer(newest, "5 December 2026", "US")), `The newest ${SITE.gameShort} set is ${SET} (5 December 2026). Cheapest in US stores, checked by ${US} on 21 December 2026: Booster Box $40.99 at Shop A.`);
  assert.equal(partsText(setsAnswer(newest, "5 December 2026", "SG")), `The newest ${SITE.gameShort} set is ${SET} (5 December 2026).`);
});

const product = (offers: Offer[], market: Market = "US", extra: { upcoming?: boolean; refCents?: number | null } = {}) =>
  partsText(productAnswer({ name: `${SET} Booster Box`, upcoming: false, refCents: 5000, offers, day: DAY, storeName, ...extra }, market));

const LEAD = `Checked by ${US} on 21 December 2026: `;

test("a product page says who checked, the day, the price and the store before the name its heading has just said", () => {
  assert.equal(product([...NEVER.slice(1), o("a", 4299), o("b", 4099)]), `${LEAD}$40.99 at Shop B is the cheapest in-stock price in US stores for ${SET} Booster Box. 2 stores have it in stock.`);
  assert.equal(product([o("a", 4099)]), `${LEAD}$40.99 at Shop A is the cheapest in-stock price in US stores for ${SET} Booster Box. 1 store has it in stock.`);
  assert.equal(product([o("a", 6000, "US", { preorder: true })], "US", { upcoming: true }), `${LEAD}$60.00 at Shop A is the cheapest pre-order price in US stores for ${SET} Booster Box. 1 store has it open for pre-order.`);
});

test("TCGplayer's lower price stands beside the store's, and answers when no store here has the product; it is never a store", () => {
  assert.equal(product([o("tcgplayer", 3900), o("a", 4099)]), `${LEAD}$40.99 at Shop A ($39.00 on TCGplayer) is the cheapest in-stock price in US stores for ${SET} Booster Box. 1 store has it in stock.`);
  assert.equal(product([o("tcgplayer", 4500), o("a", 4099)]), product([o("a", 4099)]), "a dearer one is left to the table");
  assert.equal(product([o("tcgplayer", 3900), o("co", 3500, "UK")]), `${LEAD}$39.00 on TCGplayer. No US store we read has ${SET} Booster Box in stock. In the UK: £35.00 at Wilson Trading Card Co.`);
  assert.equal(product([o("a", 4099)], "UK"), `${LEAD}US$40.99 at Shop A in the US. No UK store we read has ${SET} Booster Box in stock.`);
  assert.equal(product([o("ebay", 90), o("amazon", 80)]), `${LEAD}no store we read has ${SET} Booster Box in stock. TCGplayer's market price is $50.00.`);
  assert.equal(product([], "US", { refCents: null }), `${LEAD}no store we read has ${SET} Booster Box in stock.`);
});

const box = (label: string, offers: Offer[], of = SET): WantedProduct => ({ name: `${withGame(of)} ${label}`, label, offers });
const wanted = (list: WantedProduct[], market: Market = "US") => partsText(wantedAnswer(list, market, DAY, storeName));

test("the home page and the type pages open with the product people open most that a store here has, when a second store backs its price", () => {
  const list = [box("Mini Box", [o("a", 1999), o("b", 2099)]), box("Booster Box [1st Edition]", [...NEVER, o("b", 4299), o("a", 4099)]), box("Booster Box", [o("a", 100), o("co", 9000, "SG"), o("b", 9100, "SG")], "Older Set")];
  assert.equal(wanted(list), `Cheapest ${G} Booster Box [1st Edition] in US stores, checked by ${US} on 21 December 2026: $40.99 at Shop A.`);
  assert.equal(wanted(list, "SG"), `Cheapest ${withGame("Older Set")} Booster Box in Singapore stores, checked by ${US} on 21 December 2026: S$90.00 at Wilson Trading Card Co.`);
  assert.equal(wanted([box("Booster Box", NEVER)]), "", "a paid row, a stale one, a sold-out one and a pre-order are no store's box");
  assert.equal(wanted(list, "UK"), "", "a market with none in stock says nothing, it borrows no other market's");
  assert.equal(wanted([box("Booster Box", [o("a", 1999), o("b", 4999)])]), "", "one store far under the next is likelier a misread listing than a price");
  assert.equal(wanted([box("Booster Box", [o("a", 4099), o("a", 4100)])]), "", "two listings of one store do not back each other");
});

test("a price is backed only by a second store that asks about the same", () => {
  // US$104.95 with the next shop at US$190: the likeliest reading is a pack filed as the box.
  assert.equal(backedLow([...NEVER, o("a", 10495), o("b", 19000)], "US"), null);
  assert.deepEqual(backedLow([...NEVER, o("a", 10495), o("b", 12594)], "US"), o("a", 10495));
  assert.equal(backedLow([o("a", 10495), o("a", 10500)], "US"), null, "a second listing of the same shop backs nothing");
  assert.equal(backedLow(NEVER, "US"), null);
});

test("the price report says how often a US store beats TCGplayer", () => {
  assert.equal(beatsAnswer({ compared: 84, storeCheaper: 55, medianSaving: 9.3 }), "US stores beat TCGplayer's market price on 65% of 84 sealed products, by a median of 9.3%.");
  assert.equal(beatsAnswer({ compared: 1200, storeCheaper: 0, medianSaving: null }), "US stores beat TCGplayer's market price on 0% of 1,200 sealed products.");
  assert.equal(beatsAnswer({ compared: 0, storeCheaper: 0, medianSaving: null }), "");
});

test("no deal is named that TCGplayer's own row beats or no second store comes near", () => {
  // 22 Dec 2026: the January page opened with a US$40.99 box, "37% under the store median", while TCGplayer's row on its page said US$31.32.
  const named = saleDeals(["UK", "US", "AU", "CA", "EU", "SG"]).map((d) => ({ id: Number(d.key.split(":")[1]), market: d.market, cents: d.cents }));
  const top = topDeal();
  if (top) named.push({ id: top.p.id, market: "US", cents: top.offer.cents });
  for (const d of named) {
    const { offers } = priceOf(d.id);
    assert.equal(backedLow(offers, d.market)?.cents, d.cents, `${d.market}:${d.id} is the cheapest a store has it for`);
    assert.ok(!offers.some((x) => x.source === "tcgplayer" && x.market === d.market && x.inStock && x.cents < d.cents), `${d.market}:${d.id} is cheaper on TCGplayer`);
  }
});

test("a sale page opens with a deal in each of its first three countries, in that country's money; the Deal Finder with the US one", () => {
  const sale = partsText(saleAnswer([{ market: "AU", name: `${G} Booster Box`, cents: 17500, pct: 30 }, { market: "UK", name: "X", cents: 8250, pct: 25 }, { market: "US", name: "Y", cents: 500, pct: 20 }], DAY));
  assert.equal(sale, `Top deals, checked by ${US} on 21 December 2026: in Australia, ${G} Booster Box A$175.00 (30% under the store median); in the UK, X £82.50 (25% under); in the US, Y US$5.00 (20% under).`);
  assert.deepEqual(saleAnswer([], DAY), []);
  assert.equal(partsText(dealAnswer({ name: "X", cents: 8999, store: "Shop B", pct: 14 }, DAY)), `Top US deal, checked by ${US} on 21 December 2026: X, US$89.99 at Shop B, 14% under TCGplayer's market price.`);
  assert.deepEqual(dealAnswer(null, DAY), []);
});

test("the movers open with the week's biggest riser and faller, and say whose price moved", () => {
  const up = { name: "X", cents: 5000, change: 12.34 };
  const down = { name: "Y", cents: 1000, change: -8 };
  assert.equal(partsText(moversAnswer(up, down, DAY)), `Biggest riser this week, checked by ${US} on 21 December 2026: X, up 12.3% to US$50.00; biggest faller, Y, down 8.0% to US$10.00 (TCGplayer market price).`);
  assert.deepEqual(moversAnswer(null, down, DAY), []);
});

test("today's own lines hold a price and a day in the first 200 characters, and name no paid row as a store", () => {
  const home = homeLine();
  assert.ok(home.US, "the server HTML carries the US line");
  const lists = [home, ...sealedHubs().map((h) => typeLine(h.items))];
  for (const [m, parts] of lists.flatMap((l) => Object.entries(l))) {
    const first = partsText(parts!).slice(0, 200);
    assert.match(first, /checked by .* on \d{1,2} \w+ 20\d\d: .*[$£€]\d/, m);
    assert.doesNotMatch(first, /TCGplayer|eBay|Amazon/);
  }
  const sale = partsText(saleLine(saleDeals(["AU", "UK", "CA", "US", "EU", "SG"])));
  if (sale) assert.match(sale, /^Top deals, checked by .* on \d{1,2} \w+ 20\d\d: in [\w ]+, .*\d% under/);
  assert.ok(sale.split(SITE.gameShort).length <= 2 + (US.includes(SITE.gameShort) ? 1 : 0), "the game's name is said once");
  const deal = partsText(dealLine());
  if (deal) assert.match(deal.slice(0, 200), /^Top US deal, checked by .* on \d{1,2} \w+ 20\d\d: .*US\$\d/);
});

test("the line is plain text in the HTML, the US one first, and the longest of the six keeps its height", () => {
  const lines = byMarket((m) => setAnswer(set([p("Booster Box", [o("a", 4099), o("b", 3900, "UK")])]), m));
  const html = renderToStaticMarkup(React.createElement(AnswerLine, { lines, tail: "Out 5 February 2027." }));
  assert.match(html, /data-answer=""/);
  assert.match(html, /<strong class="tabular text-ink">\$40\.99<\/strong> at Shop A\. Out 5 February 2027\.<\/span><\/p>$/);
  assert.doesNotMatch(html, /£39/);
  assert.match(html, /data-hold="[^"]* found no [^"]* Out 5 February 2027\."/);
  assert.equal(renderToStaticMarkup(React.createElement(AnswerLine, { lines: {} })), "");
  assert.equal(renderToStaticMarkup(React.createElement(AnswerParts, { parts: ["on ", { date: DAY }] })), `on <span data-checked-date="">${DAY}</span>`);
});

test("nothing but the share button stands between the heading and the line", () => {
  for (const page of ["page", "preorders/page", "preorders/[slug]/page", "sets/page", "sets/[slug]/page", "sealed/page", "sealed/[type]/page", "card/[slug]/page", "price-report/page"]) {
    const src = readFileSync(`src/app/${page}.tsx`, "utf8");
    const between = src.slice(src.indexOf("</h1>") + 5, src.indexOf("<AnswerLine"));
    assert.ok(src.includes("</h1>") && between.length > 0, `${page} has both`);
    assert.doesNotMatch(between.replace(/\{\/\*[\s\S]*?\*\/\}/g, ""), /<(p|h2|ul|dl|section|Link)\b/, page);
  }
  // The pages whose line is the same in every market.
  for (const page of ["app/movers/page", "app/tools/deal-finder/page", "app/hot-100/page", "components/HolidayDealsPage", "components/SaleSeasonPage"]) {
    const src = readFileSync(`src/${page}.tsx`, "utf8");
    const between = src.slice(src.indexOf("</h1>") + 5, src.indexOf("<AnswerParts"));
    assert.ok(src.includes("</h1>") && between.length > 0, `${page} has both`);
    assert.equal((between.match(/<(p|h2|ul|dl|section|Link)\b/g) ?? []).length, 1, `${page}: the line's own paragraph and no other`);
  }
});

test("a set's booster box is the plain one, whichever edition, never the mini box filed beside it", async () => {
  const { boosterBox } = await import("@/lib/hubs");
  const b = (id: number, name: string, sealedType = "Booster Box") => ({ id, name, sealedType }) as unknown as Product;
  const list = [b(1, "Speed Duel GX: Midterm Destruction Mini Box"), b(2, "Glorious Victors Booster Box [1st Edition]"), b(3, "Glorious Victors Case", "Case")];
  assert.equal(boosterBox(list)?.id, 2);
  assert.equal(boosterBox([list[2]]), undefined);
});
