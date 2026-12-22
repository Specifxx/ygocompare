"use client";
// YGO Compare's takeover pop-up (ported from Gundam Compare when YGO Compare came back on its own, owner 2026-12-18; the kit is
// the owner's 2026-12-16 "All sites should have popups"; this site has TCGplayer and eBay). Booster boxes and cases lead the tiles. The rules are lib/takeover-kit.ts, shared with the other sites. Each
// browser gets TCGplayer or eBay, 50/50, kept.
//   • TCGplayer arm: the side rails' sealed products (sealedRailAds, handed down by the layout), US$ ≈ in the visitor's currency;
//     /go from=takeover-tcg.
//   • eBay arm: the import's own eBay listings for the market (/api/popup-ebay?k=takeover, no new eBay call), else a tagged eBay
//     search per sealed product; /go from=takeover-ebay.
import { useMarket } from "./ClientPrefs";
import { NoPopupsForPremium } from "./premium/NoPopupsForPremium";
import { TakeoverKit, type KitConfig, type KitTile } from "./TakeoverKit";
import { trackPremium } from "@/lib/premium-member";
import { CORE_QUIET } from "@/lib/core-quiet";
import { ebaySearchUrl, goHref } from "@/lib/affiliate";
import { tcgAdPrice } from "@/lib/ad-price";
import type { AdTile } from "@/lib/card-ads";
import type { Market } from "@/lib/site-types";
import type { KitStore } from "@/lib/takeover-kit";
import { SITE } from "@/site.config";
import { POPUPS_ON } from "@/lib/traffic-gate";

export const SITE_TAKEOVER_ON = (false) && POPUPS_ON; // traffic gate (owner, 19 Dec 2026); OFF (owner, 2026-12-20: pop-ups hurt the sites; reversible)

type EbayMarket = "US" | "UK" | "AU" | "CA";
const ebayMarketOf = (m: Market): EbayMarket => (m === "UK" || m === "AU" || m === "CA" ? m : "US");

/** Cases first, then booster boxes and displays (owner, 2026-12-18: "boxes and cases everywhere"), then the rest in the rails'
 *  popularity order (a stable sort). Read from the title only: a case's box count is never guessed. */
const CASE = /\bcase\b/i;
const BOX = /\b(booster box|display)\b/i;
export function boxesFirst<T extends { name: string }>(tiles: T[]): T[] {
  const tier = (n: string) => (CASE.test(n) ? 0 : BOX.test(n) ? 1 : 2);
  return tiles.map((t, i) => ({ t, i, b: tier(t.name) })).sort((a, b) => a.b - b.b || a.i - b.i).map((x) => x.t);
}

const live = new Map<string, Promise<KitTile[]>>();
function loadEbay(market: Market): Promise<KitTile[]> {
  let p = live.get(market);
  if (!p) {
    p = fetch(`/api/popup-ebay?m=${market}&k=takeover`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { tiles?: KitTile[] } | null) => j?.tiles ?? [])
      .catch(() => []);
    live.set(market, p);
  }
  return p;
}

function YgoTakeover({ sealed, tcgAll }: { sealed: AdTile[]; tcgAll: string }) {
  const { market } = useMarket();
  const fx = undefined; // This site keeps no exchange rates: outside the US the tile shows the real US$ price, labelled "US$".
  const em = ebayMarketOf(market);
  const kits = boxesFirst(sealed.filter((t) => t.image && t.url));
  const load = async (s: KitStore): Promise<KitTile[]> => {
    if (s === "tcgplayer") return kits.map((t) => ({ key: String(t.id), href: goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, "takeover-tcg"), image: t.image, name: t.name, price: tcgAdPrice(t.cents, market, fx) }));
    const got = em === market ? await loadEbay(market) : [];
    if (got.length >= 4) return got;
    return kits.map((t) => ({ key: String(t.id), href: goHref({ url: ebaySearchUrl(t.name, em), source: "ebay", market: em }, t.id, "takeover-ebay"), image: t.image, name: t.name, price: null }));
  };
  const cfg: KitConfig = {
    on: SITE_TAKEOVER_ON,
    quiet: CORE_QUIET,
    stores: ["tcgplayer", "ebay"],
    holdout: 0,
    siteName: SITE.name,
    what: `sealed ${SITE.game}`,
    converted: false,
    allHref: (s) =>
      s === "ebay"
        ? goHref({ url: ebaySearchUrl(`${SITE.game} booster box`, em), source: "ebay", market: em }, undefined, "takeover-ebay")
        : goHref({ url: tcgAll, source: "tcgplayer", market: "US" }, undefined, "takeover-tcg"),
    // One RiftCompare Premium covers every site of the network (owner, 2026-12-17; lib/popup-upsell.ts).
    premium: { href: "/premium", onClick: () => trackPremium("premium_cta", { surface: "popup-upsell" }) },
  };
  return <TakeoverKit cfg={cfg} load={load} />;
}

/** Never for Premium members (owner, 2026-12-13). */
export function SiteTakeover(props: { sealed: AdTile[]; tcgAll: string }) {
  return (
    <NoPopupsForPremium>
      <YgoTakeover {...props} />
    </NoPopupsForPremium>
  );
}
