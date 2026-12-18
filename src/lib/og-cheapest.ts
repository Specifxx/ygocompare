// The price on a product's photo card (app/og/p/[slug]/route.tsx). Here, not in the route: a route file may export only route fields.
import type { Offer } from "./site-types";

const NOT_STORES = new Set(["ebay", "tcgplayer", "amazon"]);

/** The cheapest in-stock store offer in the US and how many stores have it in stock (eBay, TCGplayer and Amazon never count). */
export function cheapestStore(offers: readonly Offer[]): { best: Offer | null; stores: number } {
  const open = offers.filter((o) => o.market === "US" && o.inStock && o.cents > 0 && !NOT_STORES.has(o.source) && o.currency === "USD");
  open.sort((a, b) => a.cents - b.cents);
  return { best: open[0] ?? null, stores: new Set(open.map((o) => o.source)).size };
}

