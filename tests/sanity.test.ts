import { test } from "node:test";
import assert from "node:assert/strict";
import { displayUnits, ebayBand, ebayBandOf, ebayReferenceUsd, ebayTrusted, pricedAsOneUnit, tcgplayerOfferCents } from "@/lib/import/sanity";

test("a TCGplayer low under half the market shows the market price", () => {
  // Hyperia City booster box, 2026-10-27: low $1.00, market $150.67.
  assert.equal(tcgplayerOfferCents([100], 15067), 15067);
  assert.equal(tcgplayerOfferCents([13999], 15067), 13999);
  assert.equal(tcgplayerOfferCents([], 15067), 15067);
  assert.equal(tcgplayerOfferCents([500], null), 500);
  assert.equal(tcgplayerOfferCents([1], 15), 1);
  assert.equal(tcgplayerOfferCents([], null), null);
});

test("eBay rows need a reference and must sit within 0.25x-4x of it", () => {
  // Stardust Trails booster pack, 2026-10-27: no TCGplayer price, stores ~$5-12,
  // eBay rows at $74-$129 were booster boxes.
  const ref = ebayReferenceUsd(null, [12, 5.5, 6.65].map((d) => d * 100));
  assert.equal(ref, 550);
  assert.equal(ebayTrusted(8263, ref), false);
  assert.equal(ebayTrusted(700, ref), true);
  assert.equal(ebayTrusted(700, null), false);
  assert.equal(ebayReferenceUsd(15067, [100]), 15067);
});

test("a display priced like one of its units is that unit", () => {
  // Live 2026-11-28: j2games' US$11.99 "...mini-box-display-toys" on the US$33.34 Midterm Paradox Mini Box Display.
  const products = [
    { id: 1, setId: 10, kind: "sealed", name: "Speed Duel GX: Midterm Paradox Mini Box Display" },
    { id: 2, setId: 10, kind: "sealed", name: "Speed Duel GX: Midterm Paradox Mini Box" },
    { id: 3, setId: 20, kind: "sealed", name: "Shining Victories: Special Edition Display Box" },
    { id: 4, setId: 20, kind: "sealed", name: "Shining Victories: Special Edition Box" },
    { id: 5, setId: 30, kind: "sealed", name: "Magnificent Maestros Display" },
    { id: 6, setId: 40, kind: "sealed", name: "Fire Kings Structure Deck [1st Edition]" },
    { id: 7, setId: 41, kind: "sealed", name: "Fire Kings Structure Deck Display [1st Edition]" },
  ];
  const units = displayUnits(products);
  assert.equal(units.get(1), 2);
  assert.equal(units.get(3), 4);
  assert.equal(units.has(5), false); // no unit product
  assert.equal(units.has(7), false); // another set's deck is not its unit
  // "Structure Deck Display Box" -> "Structure Deck"; two products sharing the unit's name -> no unit.
  const more = displayUnits([
    { id: 11, setId: 50, kind: "sealed", name: "Rokket Revolt Structure Deck Display Box" },
    { id: 12, setId: 50, kind: "sealed", name: "Rokket Revolt Structure Deck" },
    { id: 13, setId: 60, kind: "sealed", name: "X Mini Box Display" },
    { id: 14, setId: 60, kind: "sealed", name: "X Mini Box" },
    { id: 15, setId: 60, kind: "sealed", name: "X Mini-Box" },
    { id: 16, setId: 70, kind: "sealed", name: "Y Deck Box Display" },
    { id: 17, setId: 70, kind: "sealed", name: "Y Deck" },
  ]);
  assert.equal(more.get(11), 12);
  assert.equal(more.has(13), false);
  assert.equal(more.has(16), false); // only the "box" right after "display" is dropped
  assert.equal(pricedAsOneUnit(1199, 3334, 945), true);
  assert.equal(pricedAsOneUnit(3199, 3334, 945), false); // a display's real price
  assert.equal(pricedAsOneUnit(1599, 3334, 945), false); // over 1.5x one unit
  assert.equal(pricedAsOneUnit(1199, 2000, 945), false); // half the display's market or more
  assert.equal(pricedAsOneUnit(1199, null, 945), false);
  assert.equal(pricedAsOneUnit(1199, 3334, null), false);
});

// The prices are this site's own of 22 Dec 2026: what the shops asked (cheapest, median), TCGplayer's market, the eBay row, in cents.
const from = (cheapest: number, median: number) => [cheapest, median - 1, median, median + 1, median + 500];

test("an eBay price is held to what five or more shops ask: neither too good to be true nor far over them", () => {
  const kept = (cents: number, shops: number[], market: number | null, rate = 1) => { const b = ebayBand(shops, market, rate); return cents >= b.min && cents <= b.max; };
  assert.equal(kept(12000, from(1900, 2200), null, 1.54), false); // Yugi Muto Structure Deck in Australia
  assert.equal(kept(1614, from(299, 425), 326), false); // Blazing Dominion pack
  // Packs: the shops' prices are without postage, eBay's with it.
  assert.equal(kept(1883, from(295, 449), 250, 1.4355), true); // Alliance Insight pack in Canada
  assert.equal(kept(995, from(1200, 1350), 1387), true); // Blue-Eyes White Destiny Structure Deck: a real discount
  assert.equal(kept(850, from(1200, 1350), 1387), false);
  assert.equal(kept(850, from(1200, 1350).slice(1), 1387), true, "four shops are too few to judge by");
});

test("the band reads each shop once, in the market's own currency, and never a paid row", () => {
  const row = (source: string, cents: number, market = "US", inStock = true) => ({ source, market, cents, inStock });
  const five = [8000, 9500, 10000, 11000, 12000];
  const rows = [row("s0", 9000), ...five.map((c, i) => row(`s${i}`, c)), row("sold", 2000, "US", false), row("ebay", 1000), row("tcgplayer", 1100), row("amazon", 1200), row("ca", 1300, "CA")];
  assert.deepEqual(ebayBandOf(rows, "US", 9000, 1), ebayBand(five, 9000));
  assert.deepEqual(ebayBand(five, 9000), { min: 6000, max: 18300 });
  assert.deepEqual(ebayBandOf(five.map((c, i) => row(`s${i}`, c, "CA")), "CA", 9000, 1.4), { min: 6000, max: 18900 + 1120 });
  assert.deepEqual(ebayBandOf(rows, "CA", 9000, 1.4), { min: 0, max: Infinity });
  assert.deepEqual(ebayBandOf(undefined, "US", 9000, 1), { min: 0, max: Infinity });
});
