"use client";
// The ONE ad block of a page (owner, 2026-11-13: "one bigger, subtler horizontal ad … inside the page content … native", in place of
// the side rails and the old strips): a full-column-width card of up to six larger tiles, eBay and TCGplayer taking turns (eBay
// first), scrolling sideways where the column is narrow. The tiles are the import's own eBay results and TCGplayer prices
// (lib/card-ads.ts): no request, no extra eBay call. A kit page (SITE.kits) passes its eBay kit tiles instead.
//
//   • Calm: the site's own card, border and surface tokens, a small muted "Ad" pill, no brand colours, nothing floating or fixed.
//   • Browser only, like the rails it replaces: the server sends an empty box of the block's exact height (INLINE_H), so no crawler
//     sees it and the page never moves (CLS 0). It draws after hydration, and only when there are enough tiles (inlineReady,
//     judged on the baseline market so the server and the browser agree).
//   • Placed by the page BELOW its main content (card, kit and set pages under the price table; the home page between sections;
//     lists after the grid). Never beside a buy button, never above a price, never in the quick view, one per page.
//   • Every link is rel sponsored through /go under `<page>-inline-ebay` or `<page>-inline-tcg` (and `-all`)..
import { useEffect, useState } from "react";
import { applyAdLook } from "@/lib/ad-look";
import { SITE } from "@/site.config";
import type { CardAds } from "@/lib/card-ads";
import type { KitAdTile } from "@/lib/kits";
import { ebaySearchUrl, goHref } from "@/lib/affiliate";
import { money } from "@/lib/format";
import { bannerSides, inlineReady } from "@/lib/inline-ads";
import { useMarket } from "./ClientPrefs";
import { PhoneTcgAds, type AdAbout } from "./PhoneTcgAds";
import { ADS_ON } from "@/lib/traffic-gate";

const SEARCH_MARKETS = ["US", "UK", "AU", "CA"] as const;

/** `search`: lib/card-ads.ts adSearch(), computed on the server (this file never reads the data files). */
export interface InlineSearch {
  ebayQuery: string;
  tcgplayerUrl: string;
}

// 2026-12-01 (owner: "get rid of the horizontal ones since the vertical ones are all we need"): from the width the side columns show
// (GutterAds GUTTER_MIN) the horizontal banners are hidden, and below it the page keeps ONE compact banner (TCGplayer's; eBay's
// only when TCGplayer has nothing to show) instead of the pair.
/** OFF since 2026-12-03 (owner: "remove any of the other ads that aren't getting clicks"): under the bar of 2 clicks per 100 viewers or A$20 a week outside a sale. DECISIONS.md, 2026-12-03. */
export const INLINE_ADS_ON = (false) && ADS_ON; // traffic gate (owner, 19 Dec 2026)

export function InlineAds(props: { ads?: CardAds; search?: InlineSearch; kit?: KitAdTile[]; page: string; about?: AdAbout | null; className?: string }) {
  // Off on every width since 2026-12-03; under the rails' width the phone TCGplayer strip takes its place (owner, 2026-12-08).
  if (!INLINE_ADS_ON) return props.kit ? null : <PhoneTcgAds page={props.page} allUrl={props.search?.tcgplayerUrl} own={props.ads?.tcgplayer} about={props.about} className={props.className} />;
  return <InlineAdsOn {...props} />;
}

function InlineAdsOn({ ads, search, kit, page }: { ads?: CardAds; search?: InlineSearch; kit?: KitAdTile[]; page: string }) {
  useEffect(() => applyAdLook(), []);
  const { market } = useMarket();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!inlineReady(ads, kit)) return null;
  const searchMarket = (SEARCH_MARKETS as readonly string[]).includes(market) ? (market as (typeof SEARCH_MARKETS)[number]) : "US";
  const us = market === "US";

  if (kit) {
    if (!mounted) return <div aria-hidden="true" className="bnr-box" />;
    return <KitBlock tiles={kit} page={page} market={searchMarket} />;
  }
  if (!ads || !search) return null;
  const base = bannerSides(ads, "US");
  if (!mounted) {
    return (
      <div aria-hidden="true" className="bnr-grid min-[1440px]:hidden">
        {base.ebay && !base.tcgplayer && <div className="bnr-box" />}
        {base.tcgplayer && <div className="bnr-box" />}
      </div>
    );
  }
  const { ebay, tcgplayer, ebayMarket } = bannerSides(ads, market);
  const ebayAll = goHref({ url: ebaySearchUrl(search.ebayQuery, searchMarket), source: "ebay", market: searchMarket }, undefined, `${page}-banner-ebay-all`);
  const tcgAll = goHref({ url: search.tcgplayerUrl, source: "tcgplayer", market: "US" }, undefined, `${page}-banner-tcg-all`);
  return (
    <div className="bnr-grid min-[1440px]:hidden">
      {ebay && !tcgplayer && (
        <Banner
          brand="eBay"
          page={page}
          headline={`${SITE.gameShort} sealed on eBay`}
          sub="Live Buy It Now listings"
          cta="Browse on eBay"
          ctaHref={ebayAll}
          note={`Ad: ${SITE.name} may earn a commission from eBay purchases, at no cost to you.${ebayMarket !== market ? " Listings from eBay US." : ""}`}
        >
          {ebay.map((t) => (
            <BannerTile key={`e-${t.id}`} name={t.name} image={t.image!} price={money(t.cents, t.currency)} line="Buy It Now"
              href={goHref({ url: t.url, source: "ebay", market: ebayMarket }, t.id, `${page}-banner-ebay`)} />
          ))}
        </Banner>
      )}
      {tcgplayer && (
        <Banner
          brand="TCGplayer"
          page={page}
          headline={`${SITE.gameShort} sealed on TCGplayer`}
          sub="Market prices from TCGplayer"
          cta="Browse on TCGplayer"
          ctaHref={tcgAll}
          note={`Ad: ${SITE.name} may earn a commission from TCGplayer purchases, at no cost to you.${!us ? " Prices in US$." : ""}`}
        >
          {tcgplayer.map((t) => (
            <BannerTile key={`t-${t.id}`} name={t.name} image={t.image!} price={us ? money(t.cents, t.currency) : `US${money(t.cents, t.currency)}`} line="Market price"
              href={goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, `${page}-banner-tcg`)} />
          ))}
        </Banner>
      )}
    </div>
  );
}

function Banner({ brand, page, headline, sub, cta, ctaHref, note, children }: { brand: string; page: string; headline: string; sub: string; cta: string; ctaHref: string; note: string; children: React.ReactNode }) {
  return (
    <aside data-ad="inline" data-ad-page={page} aria-label={`Ad: ${headline}`} className="bnr-box bnr">
      <div className="bnr-head">
        <div className="min-w-0">
          <p className="flex items-center gap-2">
            <span className="ad-pill">Ad</span>
            <span className="font-display text-base font-bold tracking-tight">{brand}</span>
          </p>
          <p className="mt-0.5 truncate text-xs text-muted">{headline} · {sub}</p>
        </div>
        <a href={ctaHref} rel="sponsored nofollow noopener" target="_blank" className="btn-ghost shrink-0 !px-4 !py-2 text-xs sm:text-sm">
          {cta} →
        </a>
      </div>
      <ul role="list" className="scroller bnr-tiles">
        {children}
      </ul>
      <p className="bnr-note">{note}</p>
    </aside>
  );
}

function BannerTile({ name, image, price, line, href }: { name: string; image: string; price: string; line: string; href: string }) {
  return (
    <li className="w-[128px]">
      <a href={href} rel="sponsored nofollow noopener" target="_blank" className="group flex h-full flex-col" title={`${name} · ${price}`}>
        <span className="plate relative block h-[76px] w-full">
          <img src={image} alt={name} width={120} height={76} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain p-1" />
        </span>
        <span className="mt-1 line-clamp-2 h-8 text-[11px] font-semibold leading-4 group-hover:text-brand">{name}</span>
        <span className="tabular block h-[18px] truncate text-sm font-bold leading-[18px]">{price}</span>
        <span className="block h-3.5 truncate text-[10px] uppercase leading-[14px] tracking-wide text-muted">{line}</span>
      </a>
    </li>
  );
}

/** The kit page's block: the kits' own box photos, each a tagged eBay search for that kit (no eBay API call, so no price). */
function KitBlock({ tiles, page, market }: { tiles: KitAdTile[]; page: string; market: (typeof SEARCH_MARKETS)[number] }) {
  const prefix = SITE.kits?.searchPrefix ?? "";
  const href = (query: string, jan: string | undefined, from: string) =>
    goHref({ url: ebaySearchUrl(`${prefix} ${query}`.trim(), market), source: "ebay", market }, jan ? Number(jan) : undefined, from);
  return (
    <Banner
      brand="eBay"
      page={page}
      headline="These kits on eBay"
      sub="Search eBay for each"
      cta="Browse on eBay"
      ctaHref={href("", undefined, `${page}-banner-ebay-all`)}
      note={`Ad: ${SITE.name} may earn a commission from eBay purchases, at no cost to you.`}
    >
      {tiles.slice(0, 6).map((t) => (
        <BannerTile key={t.jan} name={t.name} image={t.image} price="Search eBay" line="eBay" href={href(t.name, t.jan, `${page}-banner-ebay`)} />
      ))}
    </Banner>
  );
}
