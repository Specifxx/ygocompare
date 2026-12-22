// This site's price feed for RiftCompare's shared alert service (DECISIONS.md,
// "Price alerts through RiftCompare's shared service", 2026-11-02): served as
// the static file /alert-feed.json (src/app/alert-feed.json/route.ts), built
// once per deploy from the same files the pages read. The service fetches it
// once a day; its format is pinned at the top of RiftCompare's
// src/lib/sister-alerts/feed.ts and by tests/alert-feed.test.ts.
//
// The price is the lowest IN-STOCK offer per market from a store or TCGplayer,
// in that market's own currency: never eBay, never a conversion.
import { SITE } from "@/site.config";
import { deals, priceOf, products, sets } from "./data";
import { preorderSetList, sealedInSet } from "./hubs";
import { launchAlertId, launchName, launchProducts, shipsNow } from "./launch";
import { inPreorderWindow, isPreorder, preorderPath } from "./preorders";
import type { Market, Offer, SetInfo } from "./site-types";

export function lowestByMarket(offers: Offer[]): Partial<Record<Market, number>> {
  const out: Partial<Record<Market, number>> = {};
  for (const o of offers) {
    if (!o.inStock || o.source === "ebay" || !(o.cents > 0)) continue;
    const cur = out[o.market];
    if (cur == null || o.cents < cur) out[o.market] = o.cents;
  }
  return out;
}

/** The cheapest price a release ships at today, per market, for its launch alert (lib/launch.ts). Nothing before it is out. */
export function launchPrices(s: SetInfo): Partial<Record<Market, number>> {
  if (isPreorder(s)) return {};
  return lowestByMarket(launchProducts(sealedInSet(s.id)).flatMap((p) => priceOf(p.id).offers).filter(shipsNow));
}

export interface AlertFeed {
  v: 1;
  site: string;
  generatedAt: string;
  items: Record<string, { n: string; u: string; p: Partial<Record<Market, number>> }>;
  deals: { n: string; u: string; r: Market; p: number; ref?: number; refLabel?: string }[];
}

export function buildAlertFeed(now = new Date()): AlertFeed {
  const items: AlertFeed["items"] = {};
  for (const p of products()) {
    const prices = lowestByMarket(priceOf(p.id).offers);
    if (!Object.keys(prices).length) continue;
    items[p.id] = { n: p.number ? `${p.name} ${p.number}` : p.name, u: `/card/${p.slug}`, p: prices };
  }
  // Launch alerts (lib/launch.ts): a new release's own item, for as long as its page lives. A deck's release has no page of its own once it is out.
  const paged = new Set(preorderSetList().map((s) => s.id));
  for (const s of sets()) {
    if (!inPreorderWindow(s)) continue;
    const prices = launchPrices(s);
    if (!Object.keys(prices).length) continue;
    items[launchAlertId(s)] = { n: `${launchName(s, sealedInSet(s.id))} (in stock after release)`, u: paged.has(s.id) ? preorderPath(s) : `/sets/${s.slug}`, p: prices };
  }
  const top = deals(40)
    .filter((d) => d.offer.source !== "ebay" && d.offer.source !== "tcgplayer")
    .slice(0, 5)
    .map((d) => ({ n: d.p.number ? `${d.p.name} ${d.p.number}` : d.p.name, u: `/card/${d.p.slug}`, r: d.offer.market, p: d.offer.cents, ref: d.market, refLabel: "TCGplayer market" }));
  return { v: 1, site: SITE.key, generatedAt: now.toISOString(), items, deals: top };
}
