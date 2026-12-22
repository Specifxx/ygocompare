// What the home page, /sealed, /sealed/<type>, the sale pages and the Deal Finder open with (2026-12-22, AEO; DECISIONS.md). Across our
// sites ChatGPT's readers open the home page more than any other page, about 570 times in the day we counted, and it said how many stores
// we read and never a price. The words are lib/answer-lines.ts's; this picks the products from today's data, the most opened first.
import { byMarket, dealAnswer, saleAnswer, wantedAnswer, withoutSet, type SaleDeal, type WantedProduct } from "@/lib/answer-lines";
import type { MarketLines, Part } from "@/lib/answer-parts";
import { checkedDay } from "@/lib/checked-day";
import { deals, priceOf, products, setById, storeDealsIn, worthFeaturing } from "@/lib/data";
import { rankBy, rankProducts } from "@/lib/home-demand";
import { shortName } from "@/lib/names";
import { isPreorder, withGame } from "@/lib/preorders";
import type { Market, Product } from "@/lib/site-types";
import { sourceNameServer } from "@/lib/sources";

/** Enough that a market where the first ones are sold out still has one two stores agree on. */
const LOOKS = 40;
const spoken = (p: Product): string => withGame(shortName(p.name).replace(/\s+/g, " ").trim());

function wantedLine(list: readonly Product[]): MarketLines {
  const out = list.filter((p) => { const s = setById(p.setId); return s && !isPreorder(s); });
  const wanted = rankProducts(out)
    .slice(0, LOOKS)
    .map((p): WantedProduct => ({ name: spoken(p), label: withoutSet(shortName(p.name), setById(p.setId)!.name), offers: priceOf(p.id).offers }));
  const day = checkedDay();
  return byMarket((m) => wantedAnswer(wanted, m, day, sourceNameServer));
}

/** The home page and /sealed: the booster box people open most, of those the front page would feature (SITE.featureMinCents). */
export const homeLine = (): MarketLines => wantedLine(products().filter((p) => p.kind === "sealed" && p.sealedType === "Booster Box" && worthFeaturing(p.id)));
/** /sealed/<type>: the same for one product type, at any price: a pack or a deck is never dear enough for the front page. */
export const typeLine = (items: readonly Product[]): MarketLines => wantedLine(items);

/** The middle of a few stores moves with one wrong listing; of five or more it does not. */
const SURE_STORES = 5;

/** A sale page, whose countries stand in the order its day matters in. A product is named once, so three countries say three things. */
export function saleLine(markets: readonly Market[]): Part[] {
  const said = new Set<number>();
  const list = markets.flatMap((market): SaleDeal[] => {
    if (said.size >= 3) return [];
    const wanted = rankBy(storeDealsIn(market, 400, "sealed"), (d) => d.p).filter((d) => !d.offer.stale && !said.has(d.p.id));
    const d = wanted.find((x) => x.stores >= SURE_STORES) ?? wanted[0];
    if (!d) return [];
    said.add(d.p.id);
    return [{ market, name: spoken(d.p), cents: d.offer.cents, pct: d.saving }];
  });
  return saleAnswer(list, checkedDay());
}

/** Past 45% under, a listing is far likelier the wrong product than a deal (lib/data.ts storeDealsIn). */
const MOST_UNDER = 45;

/** The Deal Finder: the US store deal people want most. A pre-order listing left up after release day is not one. */
export function dealLine(): Part[] {
  const d = rankBy(deals(400).filter((x) => x.offer.market === "US" && x.offer.currency === "USD" && !["ebay", "amazon", "tcgplayer"].includes(x.offer.source) && !x.offer.stale && !x.offer.preorder && x.saving <= MOST_UNDER), (x) => x.p)[0];
  return dealAnswer(d ? { name: spoken(d.p), cents: d.offer.cents, store: sourceNameServer(d.offer).trim(), pct: d.saving } : null, checkedDay());
}
