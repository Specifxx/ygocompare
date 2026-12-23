// What the home page, /sealed, /sealed/<type>, the sale pages and the Deal Finder open with (2026-12-22, AEO; DECISIONS.md). Across our
// sites ChatGPT's readers open the home page more than any other page, about 570 times in the day we counted, and it said how many stores
// we read and never a price. The words are lib/answer-lines.ts's; this picks the products from today's data, the most opened first.
import { backedLow, byMarket, dealAnswer, saleAnswer, wantedAnswer, withoutSet, type SaleDeal, type WantedProduct } from "@/lib/answer-lines";
import type { MarketLines, Part } from "@/lib/answer-parts";
import { checkedDay } from "@/lib/checked-day";
import { deals, priceOf, products, setById, storeDealsIn, worthFeaturing, type Deal } from "@/lib/data";
import { rankBy, rankProducts } from "@/lib/home-demand";
import { shortName } from "@/lib/names";
import { isPreorder, withGame } from "@/lib/preorders";
import type { Market, Offer, Product } from "@/lib/site-types";
import { sourceNameServer } from "@/lib/sources";

/** Enough that a market where the first ones are sold out still has one two stores agree on. */
const LOOKS = 40;
/** Its name without the game, for the next product of a sentence that has said the game once. */
const again = (p: Product): string => shortName(p.name).replace(/\s+/g, " ").trim();
const spoken = (p: Product): string => withGame(again(p));

function wantedLine(list: readonly Product[]): MarketLines {
  const out = list.filter((p) => { const s = setById(p.setId); return s && !isPreorder(s); });
  const wanted = rankProducts(out)
    .slice(0, LOOKS)
    .map((p): WantedProduct => ({ name: spoken(p), label: withoutSet(shortName(p.name), setById(p.setId)!.name), offers: priceOf(p.id).offers }));
  const day = checkedDay();
  return byMarket((m) => wantedAnswer(wanted, m, day, sourceNameServer));
}

/** The home page, /sealed and /price-report: the booster box people open most, of those the front page would feature (SITE.featureMinCents). */
export const homeLine = (): MarketLines => wantedLine(products().filter((p) => p.kind === "sealed" && p.sealedType === "Booster Box" && worthFeaturing(p.id)));
/** /sealed/<type>: the same for one product type, at any price: a pack or a deck is never dear enough for the front page. */
export const typeLine = (items: readonly Product[]): MarketLines => wantedLine(items);

/** The middle of a few stores moves with one wrong listing; of five or more it does not. */
const SURE_STORES = 5;

/** A deal a page's first line may name: its product's cheapest store with it in hand, a second store asks about the same, and TCGplayer's
 *  own row, in the same table, does not ask less. */
function worthNaming(d: { p: Product; offer: Offer }, market: Market): boolean {
  const { offers } = priceOf(d.p.id);
  const low = backedLow(offers, market);
  return !!low && low.cents === d.offer.cents && !offers.some((o) => o.source === "tcgplayer" && o.market === market && o.inStock && o.currency === low.currency && o.cents < low.cents);
}

/** The deals a sale page opens with, whose countries stand in the order its day matters in: what people want most, never the widest gap. A
 *  product is named once, so three countries say three things. `key` is the deal's row on the page ("US:706154"). */
export function saleDeals(markets: readonly Market[]): (SaleDeal & { key: string })[] {
  const said = new Set<number>();
  return markets.flatMap((market) => {
    if (said.size >= 3) return [];
    const wanted = rankBy(storeDealsIn(market, 400, "sealed"), (d) => d.p).filter((d) => !said.has(d.p.id) && worthNaming(d, market));
    const d = wanted.find((x) => x.stores >= SURE_STORES) ?? wanted[0];
    if (!d) return [];
    const name = said.size ? again(d.p) : spoken(d.p);
    said.add(d.p.id);
    return [{ key: `${market}:${d.p.id}`, market, name, cents: d.offer.cents, pct: d.saving }];
  });
}
export const saleLine = (top: readonly SaleDeal[]): Part[] => saleAnswer(top, checkedDay());

/** Past 45% under, a listing is far likelier the wrong product than a deal (lib/data.ts storeDealsIn). */
const MOST_UNDER = 45;

/** The US store deal under TCGplayer's market price that people want most. A pre-order listing left up after release day is not one. */
export function topDeal(): Deal | undefined {
  const open = deals(400).filter((d) => d.offer.market === "US" && d.saving <= MOST_UNDER);
  return rankBy(open, (x) => x.p).find((x) => worthNaming(x, "US"));
}
/** The Deal Finder. */
export const dealLine = (d = topDeal()): Part[] => dealAnswer(d ? { name: spoken(d.p), cents: d.offer.cents, store: sourceNameServer(d.offer).trim(), pct: d.saving } : null, checkedDay());
