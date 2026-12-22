// A release's launch alert and launch board, on its pre-order page (the card sites' launch blocks of 21 Dec 2026; here since the 22nd).
//
// - The alert (components/LaunchAlert.tsx) is a back-in-stock watch on RiftCompare's shared alert service for the feed item launchAlertId(set).
//   lib/alert-feed.ts publishes that item only once the release is out and only from offers that ship now, so a pre-order never fires it.
// - The board (components/LaunchBoard.tsx) says, per product and market, how many stores have it, how many sold out and the cheapest.
//
// Both live as long as the page does (lib/preorders.ts: 45 days after release).
import { withoutSet } from "./answer-lines";
import type { Market, Offer, Product, SetInfo } from "./site-types";
import { MARKETS } from "./site-types";

export const launchAlertId = (s: Pick<SetInfo, "slug">) => `launch:${s.slug}`;

/** Ships now: in stock, read lately, and not a pre-order (a few stores leave that mark on after release). */
export const shipsNow = (o: Offer) => o.inStock && !o.preorder && !o.stale;

const isStore = (o: Offer) => o.source !== "ebay" && o.source !== "tcgplayer" && o.source !== "amazon";

const isBox = (p: Pick<Product, "sealedType">) => p.sealedType === "Booster Box";

/** What the alert waits for: the booster boxes, or the release's own kind of product where it has none (a structure deck). `sealed` is in type order. */
export function launchProducts<T extends Pick<Product, "sealedType">>(sealed: readonly T[]): T[] {
  return sealed.filter(sealed.some(isBox) ? isBox : (p) => p.sealedType === sealed[0].sealedType);
}

/** The alert's product in an email: "Immortal Phoenix booster box", or a deck's own name, which says what it is. */
export const launchName = (s: Pick<SetInfo, "name">, sealed: readonly Pick<Product, "sealedType">[]) => (sealed.some(isBox) ? `${s.name} booster box` : s.name);

export interface LaunchRow {
  slug: string;
  name: string;
  inStock: number;
  soldOut: number;
  /** The cheapest store that ships it now. */
  cents: number | null;
}

/** The board's rows per market, every product in each, for the markets where a store has or had one. Stores only: never eBay, TCGplayer or Amazon. */
export function launchBoardRows(setName: string, products: { slug: string; name: string; offers: Offer[] }[]): Partial<Record<Market, LaunchRow[]>> {
  const out: Partial<Record<Market, LaunchRow[]>> = {};
  for (const m of MARKETS) {
    const rows = products.map((p): LaunchRow => {
      const mine = p.offers.filter((o) => o.market === m && isStore(o) && !o.stale);
      const have = mine.filter(shipsNow);
      const stores = new Set(have.map((o) => o.source));
      return {
        slug: p.slug,
        name: withoutSet(p.name, setName) || p.name,
        inStock: stores.size,
        soldOut: new Set(mine.filter((o) => !o.inStock && !stores.has(o.source)).map((o) => o.source)).size,
        cents: have.length ? Math.min(...have.map((o) => o.cents)) : null,
      };
    });
    if (rows.some((r) => r.inStock || r.soldOut)) out[m] = rows;
  }
  return out;
}
