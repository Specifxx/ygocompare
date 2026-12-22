// Price sanity for the rows the import builds itself (TCGplayer and eBay).
// Store rows are checked as they match (scripts/import-all.ts, step 1); these
// two were trusted as they came, and showed a US$1.00 TCGplayer "low" on a
// US$150 booster box and a booster-box listing as a booster pack on eBay.

/** TCGplayer's "low" is its single cheapest listing, junk included. Under half
 *  the market price it is a mislisting or a damaged copy, not a price anyone
 *  can count on: show the market price instead. Below US$3 (the store rule's
 *  floor) a cent-level low is normal and stays. */
export function tcgplayerOfferCents(lows: number[], ref: number | null | undefined): number | null {
  const low = lows.length ? Math.min(...lows) : null;
  if (low == null) return ref ?? null;
  if (ref != null && ref >= 300 && low < ref * 0.5) return ref;
  return low;
}

/** The USD price an eBay row is judged against: TCGplayer's reference, or for a
 *  product TCGplayer doesn't price yet (a launch-week pack) the cheapest
 *  in-stock store price. Null means nothing to judge by. */
export function ebayReferenceUsd(ref: number | null | undefined, storeUsd: number[]): number | null {
  if (ref != null) return ref;
  return storeUsd.length ? Math.min(...storeUsd) : null;
}

/** An eBay row is shown only against a reference, and only within a quarter to
 *  four times it (the store rule): outside that it is another product. */
export function ebayTrusted(usd: number, reference: number | null): boolean {
  return reference != null && usd >= reference * 0.25 && usd <= reference * 4;
}

/** The right product at the wrong price (TCG Prices' rule of 2026-12-22, here since 2026-12-23). The eBay row opens the price
 *  table, so where five or more shops have the product in stock it is held to what they ask, in their own market and currency:
 *   - under three quarters of the cheapest of them AND of TCGplayer's market, postage included, is too good to be true: the
 *     price of a fake or of a part, not of a bargain;
 *   - over 1.75 times their median AND over 1.5 times TCGplayer's market is not eBay's price for it, only the cheapest listing
 *     one search happened to read. The shops' prices are without postage and eBay's often include it, so a parcel's worth
 *     (US$8) comes on top: a US$10 pack is right beside US$5.
 *  With fewer shops there is nothing to hold it to but ebayTrusted, and a dear row is kept: it may be the only listing there
 *  is. No row left means the tagged search. */
export interface EbayBand {
  min: number;
  max: number;
}
export const EBAY_BAND = { shops: 5, floor: 0.75, median: 1.75, market: 1.5, postageUsd: 800 };

/** The band for one product in one market, in that market's cents. `shops`: the cheapest in-stock price of each shop;
 *  `marketCents`: TCGplayer's market in the same currency; `rate`: that currency per US dollar. */
export function ebayBand(shops: readonly number[], marketCents: number | null | undefined, rate = 1): EbayBand {
  const s = shops.filter((c) => c > 0).sort((a, b) => a - b);
  if (s.length < EBAY_BAND.shops) return { min: 0, max: Infinity };
  const median = s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  return {
    min: Math.min(s[0], marketCents || Infinity) * EBAY_BAND.floor,
    max: Math.max(median * EBAY_BAND.median, (marketCents || 0) * EBAY_BAND.market) + EBAY_BAND.postageUsd * rate,
  };
}

/** The band from a product's own offers: its in-stock store rows in the market, one price a shop. `usdMarket`: TCGplayer's
 *  market in US cents. */
export function ebayBandOf(offers: readonly { source: string; market: string; cents: number; inStock: boolean }[] | undefined, market: string, usdMarket: number | null | undefined, rate: number): EbayBand {
  const cheapest = new Map<string, number>();
  for (const o of offers ?? []) {
    if (!o.inStock || o.market !== market || /^(ebay|tcgplayer|amazon)/.test(o.source)) continue;
    cheapest.set(o.source, Math.min(o.cents, cheapest.get(o.source) ?? Infinity));
  }
  return ebayBand([...cheapest.values()], usdMarket == null ? null : usdMarket * rate, rate);
}

const words = (s: string): string[] => s.toLowerCase().match(/[a-z0-9]+/g) ?? [];

/** A display's single unit in the same set: TCGplayer names it the display's name without "Display" ("Midterm Paradox
 *  Mini Box Display" -> "Midterm Paradox Mini Box"; "Special Edition Display Box" -> "Special Edition Box"). Map of
 *  display id -> unit id; a display with no such sibling is left out. */
export function displayUnits(products: { id: number; setId: number; name: string; kind: string }[]): Map<number, number> {
  // A name two products share is ambiguous: no unit rather than a wrong one.
  const byName = new Map<string, number | null>();
  for (const p of products) {
    if (p.kind !== "sealed") continue;
    const k = `${p.setId}|${words(p.name).join(" ")}`;
    byName.set(k, byName.has(k) ? null : p.id);
  }
  const out = new Map<number, number>();
  for (const p of products) {
    if (p.kind !== "sealed") continue;
    const w = words(p.name);
    if (!w.includes("display")) continue;
    const at = w.indexOf("display");
    const plain = `${p.setId}|${w.filter((_, i) => i !== at).join(" ")}`;
    // "Display Box" -> "Box": only the "box" right after "display" is dropped.
    const unit = byName.has(plain)
      ? byName.get(plain)
      : w[at + 1] === "box"
        ? byName.get(`${p.setId}|${w.filter((_, i) => i !== at + 1 && i !== at).join(" ")}`)
        : undefined;
    if (unit != null && unit !== p.id) out.set(p.id, unit);
  }
  return out;
}

/** Live 2026-11-28 (YGO): j2games' "...midterm-paradox-mini-box-display-toys" at US$11.99 sat on the Midterm Paradox
 *  Mini Box Display (US$33 market), inside the quarter-to-4x band, while one mini box is US$9.45. A display priced like
 *  one of its units (at most 1.5x the unit's market) and under half the display's own market is one unit, not the
 *  display. It can only refuse. */
export function pricedAsOneUnit(usd: number, displayRef: number | null | undefined, unitRef: number | null | undefined): boolean {
  return displayRef != null && unitRef != null && unitRef > 0 && usd <= unitRef * 1.5 && usd < displayRef * 0.5;
}
