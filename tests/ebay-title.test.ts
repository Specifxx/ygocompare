// An eBay row opens every price table, so its listing must be THIS sealed product: whole, undamaged, the right set and design
// (lib/import/ebay-title.ts, 2026-12-23). Every title below is a real eBay title this site had saved on 22 Dec 2026, on the
// product it stood for: the wrong ones were on the site.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Product, SetInfo } from "@/lib/site-types";
import { listingMatches, pickBest, searchFilter, searchParams, useListingNames, useSetEditions, type ItemSummary } from "@/lib/import/ebay";
import { refusedTitle } from "@/lib/import/ebay-title";

/** A set, its code, and the products of it the titles below are about or could be taken for. */
const CATALOGUE: [string, string, ...string[]][] = [
  ["Tournament Pack 7", "TP7", "Tournament Pack 7 Booster Pack"],
  ["Tournament Pack 4", "TP4", "Tournament Pack 4 Booster Pack"],
  ["Spirit Warriors", "SPWA", "Spirit Warriors Booster Box", "Spirit Warriors Booster Pack"],
  ["The Secret Forces", "THSF", "The Secret Forces - Booster Box"],
  ["2-Player Starter Set", "TPSS", "2-Player Starter Set"],
  ["Gold Series 3", "GLD3", "Gold Series 3 - Booster Box"],
  ["Extreme Victory", "EXVC", "Extreme Victory - Booster Box"],
  ["2020 Tin of Lost Memories", "MP20", "2020 Tin of Lost Memories", "2020 Tin of Lost Memories Mega Pack"],
  ["Doom of Dimensions", "DOOD", "Doom of Dimensions Booster Box [1st Edition]"],
  ["Tournament Pack 3", "TP3", "Tournament Pack 3 Booster Pack"],
  ["Cyberstorm Access", "CYAC", "Cyberstorm Access - Blister Pack"],
  ["Ghosts From the Past", "GFTP", "Ghosts From the Past Booster Pack [1st Edition]", "Ghosts From the Past Box Display [1st Edition]"],
  ["Structure Deck: Spirit Charmers", "SDCH", "Spirit Charmers Structure Deck [1st Edition]"],
  ["Duel Devastator", "DUDE", "Duel Devastator Box"],
  ["Legendary Collection Kaiba", "LC06", "Legendary Collection Kaiba Mega Pack [1st Edition]"],
  ["Ra Yellow Mega Pack", "RYMP", "Ra Yellow Mega-Pack Booster Pack", "Ra Yellow Mega-Pack Booster Box"],
  ["Structure Deck: Geargia Rampage", "SDGR", "Geargia Rampage Structure Deck"],
  ["Legacy of the Valiant", "LVAL", "Legacy of the Valiant Deluxe Edition - Red", "Legacy of the Valiant Deluxe Edition"],
  ["Structure Deck: Realm of Light", "SDLI", "Realm of Light Structure Deck"],
  ["Starter Deck: Joey", "SDJ", "Starter Deck: Joey [1st Edition]", "Joey/Pegasus Starter Deck Display [1st Edition]"],
  ["Metal Raiders", "MRD", "Metal Raiders Booster Box [Unlimited Edition]", "Metal Raiders Booster Box [1st Edition]"],
  ["Crimson Crisis", "CRMS", "Crimson Crisis - Booster Pack", "Crimson Crisis - Booster Box"],
  ["Phantom Darkness", "PTDN", "Phantom Darkness - Special Edition"],
  ["Duelist Pack 2: Chazz Princeton", "DP2", "Duelist Pack: Chazz Princeton Booster Pack [1st Edition]", "Duelist Pack: Chazz Princeton Booster Pack [Unlimited Edition]"],
  ["Structure Deck: Lord of the Storm", "SD8", "Lord of the Storm Structure Deck [1st Edition]", "Lord of the Storm Structure Deck [Unlimited Edition]"],
  ["Justice Hunters", "JUSH", "Justice Hunters Booster Box [1st Edition]"],
  ["2022 Tin of the Pharaoh's Gods", "MP22", "2022 Tin of the Pharaoh's Gods", "2022 Tin of the Pharaoh's Gods Mega Pack"],
  ["2019 Gold Sarcophagus Tin", "CT16", "2019 Gold Sarcophagus Tin"],
  ["Legendary Duelists: Season 3", "LDS3", "Legendary Duelists: Season 3 Box [1st Edition]"],
  ["Magnificent Maestros", "MAMS", "Magnificent Maestros Display", "Magnificent Maestros Box"],
  ["Ghosts From the Past: The 2nd Haunting", "GFP2", "Ghosts From the Past: The 2nd Haunting Display [1st Edition]", "Ghosts From the Past: The 2nd Haunting Pack [1st Edition]", "Ghosts From the Past: The 2nd Haunting Mini Box [1st Edition]"],
  ["Duelist Pack: Jaden Yuki", "DP1", "Duelist Pack: Jaden Yuki Booster Pack [1st Edition]"],
  ["Duelist Pack: Jaden Yuki 2", "DP03", "Duelist Pack: Jaden Yuki 2 Booster Pack [1st Edition]"],
  ["Dragons of Legend", "DRLG", "Dragons of Legend Booster Pack", "Dragons of Legend Booster Pack [Unlimited Edition]"],
  ["Star Pack 2014", "SP14", "Star Pack 2014 Booster Pack"],
  ["Legend of the Crystal Beasts", "SDCB", "Legend of the Crystal Beasts Structure Deck [1st Edition]", "Legend of the Crystal Beasts Structure Deck Display"],
  ["GX Next Generation Blister Pack Promo", "GXNG", "GX Next Generation Blister Pack"],
  ["2025 Mega-Pack", "MP25", "2025 Mega-Pack Bundle", "2025 Mega-Pack Tin"],
  ["Cosmo Blazer", "CBLZ", "Cosmo Blazer: Special Edition Display", "Cosmo Blazer: Special Edition"],
  ["2012 Collectors Tin", "CT09", "2012 Collectors Tin: Wave 2.5 - Prophecy Destroyer", "2012 Collectors Tin: Wave 2 - Ninja Grandmaster Hanzo"],
  ["Pharaoh's Servant (25th Anniversary Edition)", "PSV-EN", "Pharaoh's Servant Booster Box (25th Anniversary Edition)"],
  ["2013 Collectors Tins", "CT10", "2013 Collector Tin: Wave 2 - Tempest, Dragon Ruler of Storms", "2013 Collector Tin: Wave 2 - Redox, Dragon Ruler of Boulders"],
  ["Chaos Origins", "CORI", "Chaos Origins Booster Box [1st Edition]", "Chaos Origins Booster Pack [1st Edition]"],
  ["Supreme Darkness", "SUDA", "Supreme Darkness Booster Pack [1st Edition]"],
  ["Burst of Destiny", "BODE", "Burst of Destiny Booster Pack [1st Edition]"],
  ["Battle Pack 2: War of the Giants", "BP02", "Battle Pack 2: War of the Giants Booster Box"],
  ["25th Anniversary Tin: Dueling Mirrors", "MP24", "25th Anniversary Tin: Dueling Mirrors"],
  ["Tournament Pack 8", "TP8", "Tournament Pack 8 Booster Pack"],
  ["2021 Tin of Ancient Battles", "MP21", "2021 Tin of Ancient Battles"],
  ["2019 Gold Sarcophagus Tin Mega Pack", "MP19"],
];
const sets: SetInfo[] = CATALOGUE.map(([name, code], i) => ({ id: i + 1, name, code, slug: String(i + 1), releasedOn: null, productCount: 1, upcoming: false }));
const products: Product[] = CATALOGUE.flatMap(([, , ...names], i) => names.map((name) => ({ setId: i + 1, name }))).map((p, i) => ({ id: i + 1, slug: "", kind: "sealed", number: null, rarity: null, attrs: {}, sealedType: "x", image: null, tcgUrl: "", printings: [], ...p }));
const named = (name: string) => products.find((p) => p.name === name) ?? assert.fail(`no product ${name}`);
useSetEditions(sets);
const names = useListingNames(products, sets);

const RIGHT: [string, string][] = [
  ["2022 Tin of the Pharaoh's Gods", "Yu-Gi-Oh! 2022 Mega Tin of the Pharaoh's Gods 1st Edition EURO Factory Sealed"],
  ["2019 Gold Sarcophagus Tin", "Yu-Gi-Oh! - 2019 Gold Sarcophagus Mega Tin 1st Edition - Factory Sealed"],
  ["2022 Tin of the Pharaoh's Gods Mega Pack", "YUGIOH 2022 MEGA TIN pack - TIN OF THE PHARAOH'S GODS - 1 pack -Factory Sealed"],
  ["Legendary Duelists: Season 3 Box [1st Edition]", "1x Yu-Gi-Oh! Legendary Duelists: Season 3 1st Edition Factory Sealed Mini-Box"],
  ["Magnificent Maestros Display", "Yugioh Magnificent Maestros Display Box (10 Mini Boxes) New Factory Sealed"],
  ["Ghosts From the Past: The 2nd Haunting Display [1st Edition]", "YuGiOh Ghosts From The Past 2 - The 2nd Haunting - Display Box - 1st Edition!"],
  ["Crimson Crisis - Booster Pack", "Crimson Crisis Booster Pack Yu-Gi-Oh! Sealed 2009 Non-weighed No Tampering"],
  ["GX Next Generation Blister Pack", "Yugioh GX Next Generation Blister Pack Factory Sealed Vintage 3 Pack Blister"],
  ["2025 Mega-Pack Bundle", "Yu-Gi-Oh 2025 Mega Pack Bundle (3 Packs per Tuck Box)"],
  ["Cosmo Blazer: Special Edition Display", "Yu-Gi-Oh!  Cosmo Blazer Special Edition Display SE Edition CCG TCG 10 Count"],
  ["2012 Collectors Tin: Wave 2.5 - Prophecy Destroyer", "Yu-Gi-Oh! TCG: Prophecy Destroyer - 2012 Collectors Tin | FACTORY SEALED | NEW"],
  ["Pharaoh's Servant Booster Box (25th Anniversary Edition)", "Yugioh Pharaoh's Servant 25th Anniversary Booster Box Sealed With Protector (NA)"],
  ["2013 Collector Tin: Wave 2 - Tempest, Dragon Ruler of Storms", "Konami Yu-Gi-Oh! 2013 Collector Tin: Wave 2 - Tempest, Dragon Ruler of Storms"],
  ["Chaos Origins Booster Box [1st Edition]", "Chaos Origins Booster Box English 1st Edition Sealed"],
  ["Supreme Darkness Booster Pack [1st Edition]", "Yu‑Gi‑Oh! Supreme Darkness 1st Edition Booster Pack"],
  ["Burst of Destiny Booster Pack [1st Edition]", "YuGiOh! Burst Of Destiny Booster Pack (x1) - 1st Ed - NEW Box Fresh"],
  ["Battle Pack 2: War of the Giants Booster Box", "Battle Pack 2: War of the Giants 1st Edition Booster Box Sealed - Sealed - Yu-Gi"],
  ["25th Anniversary Tin: Dueling Mirrors", "Yu-Gi-Oh! TCG: 25th Anniversary Tin: Dueling Mirrors - 3 Mega Packs"],
  // Read on 24 Dec.
  ["Duelist Pack: Jaden Yuki 2 Booster Pack [1st Edition]", "yugioh 1st EDITION DUELISTPACK JADEN YUKI 2 ENGLISH BOOSTER PACK Factory Sealed"],
  ["Dragons of Legend Booster Pack [Unlimited Edition]", "Yugioh Dragons of Legend 1 Booster Pack Unlimited Factory Sealed"],
  ["Legend of the Crystal Beasts Structure Deck [1st Edition]", "YUGIOH STRUCTURE DECK LEGEND OF THE CRYSTAL BEASTS 1ST SEALED!"],
  ["Star Pack 2014 Booster Pack", "1 Yu-Gi-Oh! Star Pack 2014 Booster Pack Sealed"],
];

/** A product, a title that is not it, and what gives the title away. */
const WRONG: [string, string, string][] = [
  ["Tournament Pack 7 Booster Pack", "Tournament Pack Vol 7 Sealed One Piece Card Booster Pack", "game not named"],
  ["Tournament Pack 4 Booster Pack", "Tournament Booster Pack 2025 Vol. 4", "game not named"],
  ["Spirit Warriors Booster Box", "Dragon Ball Super Card Game Unison Warrior 14 UW5 Cross Spirits Booster Box", "game not named"],
  ["The Secret Forces - Booster Box", "Force of Will - The Underworld of Secrets Booster Box - English Sealed 36 Packs", "game not named"],
  ["2-Player Starter Set", "Transformers Trading Card 2-Player Starter Set (New Sealed) HASBRO", "game not named"],
  ["Gold Series 3 - Booster Box", "Smyth Naruto CCG Gold Series 3 Booster Box 20 Packs Trading Cards", "game not named"],
  ["Extreme Victory - Booster Box", "Yugioh 1st Edition Extreme Victory Booster Box Display With 19 Sealed Packs", "opened"],
  ["2020 Tin of Lost Memories", "YuGiOh Complete Tablet of Lost Memories Mega Tin Set 2020, 2021, 2022 Sealed", "year"],
  ["Doom of Dimensions Booster Box [1st Edition]", "Yu-Gi-Oh! Doom of Dimensions 1st Edition Mini Booster Box 4 Packs Sealed", "mini"],
  ["Tournament Pack 4 Booster Pack", "Yu-Gi-Oh Tournament Pack 19 Factory Sealed Booster 2020 TCG Quantity Discount", "missing 4"],
  ["Cyberstorm Access - Blister Pack", "4 x YU-GI-OH! TCG Cyberstorm Access Sealed 9 Card Blister Pack YUGIOH", "several"],
  ["Ghosts From the Past Booster Pack [1st Edition]", "GHOSTS FROM THE PAST 2 GFP2 BOOSTER PACK SEALED 1ST ED TCG YUGIOH", "set code gfp2"],
  ["Spirit Charmers Structure Deck [1st Edition]", "Yu-Gi-Oh! Two Spirit Charmers Structure Decks 1st Edition", "several"],
  ["Duel Devastator Box", "Yu-Gi-Oh! 1300 cards approx Duel Devastator pre owned box Konami", "opened"],
  ["Legendary Collection Kaiba Mega Pack [1st Edition]", "YuGiOh Legendary Collection Kaiba Gameboard LCKC Mega Pack 1st Edition Box Set", "holds more"],
  ["Spirit Warriors Booster Pack", "Yu-Gi-Oh! 2 Spirit Warriors Booster Packs English 1st Edition Konami New YuGiOh", "several"],
  ["Ra Yellow Mega-Pack Booster Pack", "3 x ( RA YELLOW MEGA PACK ) Unlimited Booster Pack - New and Sealed - Yu-Gi-Oh", "several"],
  ["Geargia Rampage Structure Deck", "YU-GI-OH Geargia Rampage Structure Deck Fold-Out KONAMI Poster Insert **ONLY**", "part"],
  ["Legacy of the Valiant Deluxe Edition - Red", "Konami Yu-Gi-Oh! Legacy of the Valiant Deluxe Edition Beginner's Guide Booklet", "part"],
  ["Realm of Light Structure Deck", "Yu-Gi-Oh Realm Of Light Structure Deck Sealed Deck Out Of Box 2014 1st Edition", "part"],
  ["Starter Deck: Joey [1st Edition]", "Yugioh - Joey Starter Deck -  First Edition - Mint Condition / Unboxed", "part"],
  ["Joey/Pegasus Starter Deck Display [1st Edition]", "Yugioh Starter Deck Joey Pegasus 1st Edition Pair Display Sealed Mint SDJ SDP #1", "several"],
  ["Metal Raiders Booster Box [Unlimited Edition]", "Yu-Gi-Oh! Metal Raiders Unlimited Edition Flat Booster Box 2000's", "part"],
  ["Crimson Crisis - Booster Pack", "YuGiOh 5D's Crimson Crisis Booster Pack Box - Unlimited - Factory Sealed", "holds more"],
  ["Phantom Darkness - Special Edition", "Yu-Gi-Oh! Phantom Darkness Special Edition Booster Display Box Konami 2008", "holds more"],
  ["Duelist Pack: Chazz Princeton Booster Pack [1st Edition]", "yugioh Duelist Pack Chazz Princeton Unltd Edition 6 Cards Booster Pack Sealed", "unlimited edition"],
  ["Lord of the Storm Structure Deck [1st Edition]", "Structure Deck Lord of the Storm COMPLETE - 1st Edition - SD8 - Yu-Gi-Oh", "opened"],
  ["Justice Hunters Booster Box [1st Edition]", "Yu-Gi-Oh! 1st Edition 2 Justice Hunters Booster Box Bulk", "several"],
  ["2022 Tin of the Pharaoh's Gods", "Yu-Gi-Oh! TCG: 2022 Tin Of The Pharaoh's God Booster Pack", "part"],
  // Read on 24 Dec: two words run together, the first and the second box at once, the other print run's page.
  ["Duelist Pack: Jaden Yuki Booster Pack [1st Edition]", "yugioh 1st EDITION DUELISTPACK JADEN YUKI 2 ENGLISH BOOSTER PACK Factory Sealed", "Duelist Pack: Jaden Yuki 2"],
  ["Ghosts From the Past: The 2nd Haunting Mini Box [1st Edition]", "YuGiOh! Ghosts from the Past 1 + 2nd Haunting Mini Box - NEW/Sealed - GFTP/GFP2", "several"],
  ["Dragons of Legend Booster Pack", "Yugioh Dragons of Legend 1 Booster Pack Unlimited Factory Sealed", "Dragons of Legend Booster Pack [Unlimited Edition] (edition)"],
  ["Dragons of Legend Booster Pack [Unlimited Edition]", "Yu-Gi-Oh! Dragons of Legend Booster Pack Factory Sealed", "Dragons of Legend Booster Pack (no edition said)"],
  ["Star Pack 2014 Booster Pack", "8 Yu-Gi-Oh Star Pack VRAINS 1st Edition Booster - Sealed 2014 Gravity Feed Pack", "several"],
];

test("a right listing keeps its row, however its seller words it", () => {
  for (const [name, title] of RIGHT) {
    assert.equal(refusedTitle(named(name), title, names), null, `${name} ← ${title}`);
    assert.equal(listingMatches(named(name), title), true, `${name} ← ${title}`);
  }
});

test("a part of it, an opened or damaged one, several, or another product never opens a price table", () => {
  for (const [name, title, why] of WRONG) {
    assert.equal(listingMatches(named(name), title), false, `${name} ← ${title}`);
    assert.ok((refusedTitle(named(name), title, names) ?? "listingMatches").startsWith(why), `${why}: ${name} ← ${title}: ${refusedTitle(named(name), title, names)}`);
  }
});

test("no product's own name is refused, and none is taken for another product's", () => {
  for (const p of products) {
    assert.equal(refusedTitle(p, p.name, names), null, p.name);
    for (const q of products) if (q !== p) assert.equal(listingMatches(p, q.name), false, `${p.name} ← ${q.name}`);
  }
});

const box = named("Extreme Victory - Booster Box");
const good = "Yu-Gi-Oh! Extreme Victory Booster Box Factory Sealed";

test("damage, parts and warnings are read in the title; a seller's praise is not", () => {
  assert.equal(refusedTitle(box, good, names), null);
  for (const said of ["Small Tear", "BOX ONLY", "- please read", "SEE DESCRIPTION", "(READ)", "crushed corner", "Dented", "missing shrink", "opened box", "AS IS", "break spot", "resealed", "pre owned", "with minor damage", "Half", "MP", "bulk"])
    assert.notEqual(refusedTitle(box, `${good} ${said}`, names), null, said);
  for (const fine of ["NM", "Ships from USA box in box", "24 Packs", "Free Shipping", "In Hand", "US Seller", "unopened", "x1", "with protector"]) assert.equal(refusedTitle(box, `${good} ${fine}`, names), null, fine);
  // Without the catalogue's names the title's own words are still read.
  assert.equal(refusedTitle(box, good, null), null);
  assert.match(refusedTitle(box, `${good} NO PACKS`, null) ?? "", /^part/);
});

test("a listing eBay itself files as used, opened or graded is passed over for the next one, and so is one outside the shops' band", () => {
  const it = (price: string, condition?: string): ItemSummary => ({
    title: good, price: { value: price, currency: "USD" }, condition,
    itemLocation: { country: "US" }, shippingOptions: [{ shippingCost: { value: "0.00", currency: "USD" } }], itemWebUrl: `https://www.ebay.com/itm/${price}`,
  });
  assert.equal(pickBest(box, "US", [it("200.00", "Used"), it("210.00", "Ungraded"), it("220.00", "Open box"), it("230.00", "Graded"), it("300.00", "New/Factory Sealed")])?.cents, 30000);
  assert.equal(pickBest(box, "US", [it("300.00", "Brand New")])?.cents, 30000);
  assert.equal(pickBest(box, "US", [it("300.00")])?.cents, 30000, "a seller who set no condition is read by the title");
  // The fake at the bottom is passed over, not the product (sanity.ts ebayBand).
  assert.equal(pickBest(box, "US", [it("220.00", "New"), it("289.00", "New")], { min: 25875, max: 65000 })?.cents, 28900);
  assert.equal(pickBest(box, "US", [it("649.99", "New")], { min: 0, max: 46800 }), null);
});

test("one call reads the 50 cheapest listings of the category, in any language its seller filed", () => {
  const p = searchParams(box, "US", 100);
  assert.equal(p.get("limit"), "50");
  assert.equal(p.get("category_ids"), "2536");
  assert.equal(p.has("aspect_filter"), false);
  assert.equal(p.get("filter"), searchFilter("US", 100));
});
