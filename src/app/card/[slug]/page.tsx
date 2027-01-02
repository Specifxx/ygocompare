import { PremiumLine } from "@/components/plans/PremiumLine";
import { CaseBuy } from "@/components/CaseBuy";
import { caseBuyFor } from "@/lib/case-buy";
import type { Metadata } from "next";
import { windowPoints } from "@/lib/history-access";
import { freeLows, recordedByMarket } from "@/lib/history-chart";
import { DiscordCta } from "@/components/DiscordCta";
import Link from "@/components/Link";
import { Fragment } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { retiredCardTarget } from "@/lib/card-redirects";
import { SITE } from "@/site.config";
import { byValue, historyOf, looseSingleSetId, meta, priceOf, productBySlug, productsInSet, refCents, setById, setBySlug, storeLowsOf, historyThrough } from "@/lib/data";
import { imageAt } from "@/lib/image";
import { money, pct } from "@/lib/format";
import { shortName } from "@/lib/names";
import { PriceTable } from "@/components/PriceTable";
import { VaultOwn } from "@/components/vault/VaultOwn";
import { PriceAlert } from "@/components/PriceAlert";
import { WatchPrice } from "@/components/WatchPrice";
import { SeenPrice } from "@/components/SinceLastVisit";
import { lowestByMarket } from "@/lib/alert-feed";
import { priceRows, totalCents } from "@/lib/price-rows";
import { CardStickyBuyBar, CheckedAgo } from "@/components/CardBuy";
import { QuickEbayListings, QuickTcgListings } from "@/components/QuickListings";
import { ebayQueryOf } from "@/lib/lines";
import { EbayCallout } from "@/components/EbayCallout";
import { PriceHistory } from "@/components/PriceHistory";
import { TileGrid } from "@/components/ProductTile";
import { JsonLd } from "@/components/JsonLd";
import { AdSlot } from "@/components/AdSlot";
import { InlineAds } from "@/components/InlineAds";
import { adSearch, quickViewAds, pageAds } from "@/lib/card-ads";
import { amazonSearchUrls, goHref, tcgProductUrl } from "@/lib/affiliate";
import { TcgplayerCyberBanner } from "@/components/TcgplayerCyberBanner";
import { tcgplayerSlugOf } from "@/lib/lines";
import { amazonCells } from "@/lib/amazon-live";
import { abs } from "@/lib/site";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ShareButton } from "@/components/ShareButton";
import { attrHref, rarityHref, sealedHref } from "@/lib/hubs";

import { cardTitleCandidates, fitTitle } from "@/lib/seo-title";
import { priceValidUntil } from "@/lib/indexing";
import { productListing } from "@/lib/index-asks";
import { robotsFor } from "@/lib/robots-meta";
import { byMarket, productAnswer } from "@/lib/answer-lines";
import { checkedDay } from "@/lib/checked-day";
import { isPreorder } from "@/lib/preorders";
import { AnswerLine } from "@/components/AnswerLine";
import { gtinLabel, gtinLd } from "@/lib/gtin";
import { buyerRead } from "@/lib/buyer-read";
import { sourceNameServer } from "@/lib/sources";
import { shippedOffers } from "@/lib/store-shipping";
import { listingWords, markupOffers, productOffers } from "@/lib/stock-words";
import { MARKETS, marketInSentence, type Market, type Offer } from "@/lib/site-types";

export const dynamic = "force-dynamic"; // one CDN copy per URL (next.config.js CDN_PAGES), never ISR

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = productBySlug(params.slug);
  if (!p) return {};
  const set = setById(p.setId);
  const ref = refCents(p.id);
  const name = shortName(p.name);
  // "<card> <number> Price — <game> <set>", stepped down to fit 60 characters (lib/seo-title.ts).
  const title = fitTitle(cardTitleCandidates(name, p.number, set?.name ?? null, p.kind === "sealed")).absolute;
  const stores = new Set(priceOf(p.id).offers.map((o) => o.source)).size;
  // The header price is the cheapest row, not the TCGplayer market reference (owner, 2026-12-02: the cheapest-price header
  // must match the table, even when eBay or TCGplayer is cheapest). US default: the server does not know the visitor's market.
  const best = priceRows(priceOf(p.id).offers, "US").cheapest;
  const description = `${name} (${set?.name ?? SITE.gameShort}${p.rarity ? `, ${p.rarity}` : ""}) ${best ? `cheapest ${money(totalCents(best))}` : ref ? `is worth about ${money(ref)} today` : "has no TCGplayer market price yet"}. Compare ${stores} live prices from TCGplayer, eBay and ${SITE.gameShort} stores, with price history.`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/card/${p.slug}` },
    // Only a real comparison (3+ stores, one in stock), an upcoming set's product or a page people find in search asks to
    // be indexed (lib/indexing.ts sealedAsksIndex, 2026-11-19); the rest stay live, noindex, follow. That rule is about Google:
    // a page two stores list says so to Googlebot alone (lib/robots-meta.ts, 2026-12-22).
    ...robotsFor(productListing(p)),
    // The link preview is /og/p/<slug> (2026-12-18): the product's photo and the cheapest in-stock store price, CDN-cached, never ISR.
    openGraph: { type: "website", siteName: SITE.name, url: `/card/${p.slug}`, title, description, images: [{ url: `/og/p/${p.slug}`, width: 1200, height: 630, alt: `${name}: price comparison on ${SITE.name}` }] },
    twitter: { card: "summary_large_image", images: [`/og/p/${p.slug}`] },
  };
}

export default function CardPage({ params }: { params: { slug: string } }) {
  const p = productBySlug(params.slug);
  if (!p) {
    // A single card from before the site went sealed-only: a permanent redirect to its set (lib/card-redirects.ts).
    const to = retiredCardTarget(params.slug, (s) => (setBySlug(s)?.productCount ?? 0) > 0);
    if (to) permanentRedirect(to);
    // A single that TCGplayer filed as sealed (lib/data.ts isLooseSingle): its set, or the sealed hub.
    const loose = looseSingleSetId(params.slug);
    if (loose != null) {
      const set = setById(loose);
      permanentRedirect(set && set.productCount > 0 ? `/sets/${set.slug}` : "/sealed");
    }
    notFound();
  }
  const set = setById(p.setId);
  const upcoming = !!set && isPreorder(set);
  const priced = priceOf(p.id);
  const e = { ...priced, offers: productOffers(priced.offers, upcoming) };
  const ref = refCents(p.id);
  // The two listing blocks at the top: the quick view's own (app/api/quick), this product's listings first.
  const ads = quickViewAds(p);
  const m = meta();
  const series = historyOf(p);
  const kase = caseBuyFor(p); // the same set's case, advertised above the prices (owner, 2026-12-31; lib/case-buy.ts)
  const name = shortName(p.name);
  const related = byValue(productsInSet(p.setId).filter((x) => x.id !== p.id && x.kind === p.kind)).slice(0, 6);
  const { offers: usOffers, availability } = markupOffers(e.offers);
  const answer = { name: `${name}${p.number ? ` ${p.number}` : ""}`, upcoming, refCents: ref, offers: e.offers, day: checkedDay(), storeName: sourceNameServer };
  const read = buyerRead({
    name,
    sealedType: p.kind === "sealed" ? p.sealedType : null,
    refCents: ref,
    tcgLowCents: Object.values(e.tcg).map((t) => t.low).filter((c): c is number => c != null).sort((a, b) => a - b)[0] ?? null,
    history: series,
    today: historyThrough(),
    offers: e.offers,
    storeName: (o) => sourceNameServer(o as Offer),
    set: set ? { name: set.name, releasedOn: set.releasedOn, upcoming: set.upcoming } : null,
    siblings: p.kind === "sealed" ? productsInSet(p.setId).filter((x) => x.id !== p.id && x.kind === "sealed").map((x) => ({ name: shortName(x.name), sealedType: x.sealedType, refCents: refCents(x.id) })) : [],
    money,
    marketOrder: MARKETS,
    marketName: (mk) => marketInSentence(mk as Market),
  });
  // Sealed only: the markets' tagged searches, upgraded to the item's own page and this build's price where the API found them.
  const amazon = p.kind === "sealed" ? amazonCells(p.id, amazonSearchUrls(`${SITE.game} ${name}`)) : null;
  return (
    <article className="flex flex-col gap-8">
      {/* Product markup only when a real in-stock US offer backs it (2026-11-04,
          DECISIONS.md): Google treats a Product with none of offers, review or
          aggregateRating as an error, so a card with only a reference price
          emits no Product rather than an invalid one. */}
      {usOffers.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Product",
            name: p.name,
            image: p.image ? imageAt(p.image, "in_1000x1000") : undefined,
            sku: String(p.id),
            productID: `tcgplayer:${p.id}`,
            ...gtinLd(p.upc),
            brand: { "@type": "Brand", name: SITE.game },
            category: p.kind === "card" ? "Trading card" : "Sealed trading card product",
            url: abs(`/card/${p.slug}`),
            offers: {
              "@type": "AggregateOffer",
              priceCurrency: "USD",
              lowPrice: (Math.min(...usOffers.map((o) => o.cents)) / 100).toFixed(2),
              highPrice: (Math.max(...usOffers.map((o) => o.cents)) / 100).toFixed(2),
              offerCount: usOffers.length,
              availability,
              priceValidUntil: priceValidUntil(),
            },
          }}
        />
      )}
      <Breadcrumbs items={[{ name: "Sealed", href: "/sealed" }, ...(set ? [{ name: set.name, href: `/sets/${set.slug}` }] : []), { name }]} />
      {/* Jump links (owner's UX review, 2026-11-23, P1 13: "Add sticky anchors (Prices, History, Facts, FAQ)"). Plain anchors in
          the server HTML, no headings (the h2 outline is unchanged). */}
      {/* The quick view's order (owner, 2026-12-30). Left: the photo, the name and TCGplayer's listings, then what to do with it, the alert and the
          facts. Right: eBay's listings, the price history, the price rows, then the read. No best-price box. Phones: the two columns are
          `contents`, so their parts are one list by `order`. */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-8" data-item-page="">
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-5">
          <div className="order-1 flex min-w-0 items-start gap-4 lg:order-none lg:flex-col" data-item="head" data-top-buy="">
            {p.image && (
              <div className="plate aspect-square w-28 shrink-0 lg:aspect-auto lg:h-[220px] lg:w-full">
                <img src={imageAt(p.image, "400w")!} alt={`${name} ${SITE.gameShort} card`} className="h-full w-full object-contain p-2 mix-blend-multiply lg:p-5" width={400} height={400} />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h1 className="font-display pp-title">{name} {p.number && <span className="text-muted">{p.number}</span>} price</h1>
              {/* One quotable sentence (lib/answer-lines.ts productAnswer): who checked, the day, and the cheapest store in the visitor's own
                  market, right after the heading: an assistant's index keeps about 200 characters from there (2026-12-22). */}
              <AnswerLine lines={byMarket((mk) => productAnswer(answer, mk))} className="mt-2 text-sm text-muted" />
              <a href="#prices" className="link mt-2 inline-flex min-h-8 items-center text-sm font-semibold">See every store&rsquo;s price&nbsp;<span aria-hidden="true">↓</span></a>
            </div>
          </div>
          <div className="order-2 min-w-0 empty:hidden lg:order-none" data-item="tcg"><QuickTcgListings page ads={ads} searchUrl={adSearch(set?.name, set).tcgplayerUrl} /></div>
          <div className="order-5 min-w-0 lg:order-none" data-item="actions">
            <p className="text-sm text-muted">{ref ? <>TCGplayer market <b className="tabular-nums text-ink">{money(ref)}</b></> : "No TCGplayer market price yet"}{ref && (e.change7d != null || e.change30d != null) ? <> · 7d <span className={e.change7d == null ? "text-muted" : e.change7d >= 0 ? "text-up" : "text-down"}>{pct(e.change7d)}</span> · 30d <span className={e.change30d == null ? "text-muted" : e.change30d >= 0 ? "text-up" : "text-down"}>{pct(e.change30d)}</span></> : null}</p>
            <p className="text-sm text-muted">{listingWords(e.offers)}</p>
            {/* One short row of actions (Fiverr usability review, 2026-11-25: "a lot of the buttons have a lot of text"). */}
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
              <VaultOwn id={p.id} name={`${name}${p.number ? ` ${p.number}` : ""}`} href={`/card/${p.slug}`} image={p.image ? imageAt(p.image, "200w") : null} prices={lowestByMarket(e.offers)} hint={false} />
              <ShareButton path={`/card/${p.slug}`} name={`${name}${p.number ? ` ${p.number}` : ""}`} medium={p.kind === "sealed" ? "sealed" : "card"} offers={e.offers} compact />
            </div>
            {Object.keys(e.tcg).length > 1 && (
              <p className="mt-2 flex flex-wrap gap-2 text-xs">
                {Object.entries(e.tcg).map(([k, v]) => (
                  <span key={k} className="tag">{k}: {money(v.market ?? v.mid ?? v.low)}</span>
                ))}
              </p>
            )}
            {SITE.priceAlerts && <WatchPrice site={SITE.key} productId={p.id} prices={lowestByMarket(e.offers)} />}
            {SITE.priceAlerts && <SeenPrice productId={p.id} prices={lowestByMarket(e.offers)} />}
          </div>
          {/* The alert: after the prices on a phone, under TCGplayer's listings on a desktop. */}
          <div className="order-7 min-w-0 empty:hidden lg:order-none">{SITE.priceAlerts && <PriceAlert site={SITE.key} productId={p.id} prices={lowestByMarket(e.offers)} />}</div>
          <dl id="facts" className="scroll-mt-16 order-8 card-surface grid lg:order-none grid-cols-2 gap-x-3 gap-y-1.5 p-4 text-sm">
            {set && (<><dt className="text-muted">Set</dt><dd><Link className="link" href={`/sets/${set.slug}`}>{set.name}</Link></dd></>)}
            {p.number && (<><dt className="text-muted">Number</dt><dd>{p.number}</dd></>)}
            {p.rarity && (<><dt className="text-muted">Rarity</dt><dd>{rarityHref(p.rarity) ? <Link className="link" href={rarityHref(p.rarity)!}>{p.rarity}</Link> : p.rarity}</dd></>)}
            {p.upc && (<><dt className="text-muted">{gtinLabel(p.upc)} barcode</dt><dd className="tabular-nums">{p.upc}</dd></>)}
            <dt className="text-muted">TCGplayer ID</dt><dd className="tabular-nums">{p.id}</dd>
            {p.sealedType && (<><dt className="text-muted">Type</dt><dd>{sealedHref(p.sealedType) ? <Link className="link" href={sealedHref(p.sealedType)!}>{p.sealedType}</Link> : p.sealedType}</dd></>)}
            {Object.entries(p.attrs).slice(0, 8).map(([k, v]) => { const hubs = attrHref(k, v); return (<Fragment key={k}><dt className="text-muted">{k.replace(/([a-z])([A-Z])/g, "$1 $2")}</dt><dd>{hubs ? hubs.map((l, i) => <Fragment key={l.label}>{i > 0 ? ", " : ""}{l.href ? <Link className="link" href={l.href}>{l.label}</Link> : l.label}</Fragment>) : v}</dd></Fragment>); })}
          </dl>
        </div>
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-6" data-item="main">
          <div className="order-3 min-w-0 empty:hidden lg:order-none" data-item="ebay"><QuickEbayListings page ads={ads} query={`${ebayQueryOf(set)} ${name}`.trim()} productId={p.id} /></div>
          <section id="history" className="order-4 min-w-0 lg:order-none card scroll-mt-16 p-4 sm:p-5">
            <h2 className="mb-3 font-display text-lg font-bold tracking-tight">Price history</h2>
            <PriceHistory tcg={windowPoints(series, historyThrough())} lows={freeLows(storeLowsOf(p), historyThrough())} recorded={recordedByMarket(storeLowsOf(p), historyThrough())} src={`/api/price-history/${p.slug}`} fx={m?.fx} through={historyThrough()} />
          </section>
          <section id="prices" className="order-6 min-w-0 lg:order-none scroll-mt-16">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
              <h2 className="font-display text-lg font-bold tracking-tight">Compare prices</h2>
              <CheckedAgo at={m?.updatedAt} />
            </div>
            {kase && <CaseBuy data={kase} page="item" className="mb-3" />}
            <PriceTable {...shippedOffers(e.offers)} fx={m?.fx ?? { USD: 1 }} productId={p.id} page="card" ebayQuery={`${ebayQueryOf(set)} ${name}`.trim()} tcgUrl={tcgProductUrl(p.id)} amazon={amazon} image={p.image ? imageAt(p.image, "200w") : null} product={`${name}${p.number ? ` ${p.number}` : ""}`} checkedAt={m?.updatedAt ?? null} />
            {/* Fiverr usability review, 2026-11-25: "is this looking at all the pricing, or only the sites you get a commission from?" */}
            <p className="mt-2 text-xs text-muted">
              Every store we track is listed, whether it pays us or not: cheapest first by total price where we know the shipping, then by item price. <Link className="link" href="/methodology">How we compare</Link>
            </p>
            <PremiumLine at="item" />
            <div className="mt-3"><EbayCallout offers={e.offers} productId={p.id} query={`${SITE.ebay.query} ${name} ${p.number ?? ""}`.trim()} /></div>
          </section>
          <div className="order-7 min-w-0 lg:order-none">
            {/* TCGplayer's Cyber Weekend banner (lib/tcgplayer-cyber.ts): under the price table, 22 Nov to 1 Dec, labelled Ad. */}
            <TcgplayerCyberBanner
              href={goHref(
                { url: `https://www.tcgplayer.com/search/${tcgplayerSlugOf(set)}/product?productLineName=${tcgplayerSlugOf(set)}&q=${encodeURIComponent(name)}&ProductTypeName=Sealed+Products`, source: "tcgplayer", market: "US" },
                p.id,
                "cyber_banner",
              )}
              at={Date.now()}
              className="mt-4"
            />
            <DiscordCta href={SITE.discordInvite} className="mt-4" />
          </div>
          <div className="order-7 flex min-w-0 flex-col gap-6 lg:order-none">
          {/* The page's one ad block, right after the prices (2026-12-27: it sat at the very end, where few got to); never above them or beside a buy button. */}
          <InlineAds ads={pageAds({ setId: p.setId, kind: p.kind, exclude: p.id, fill: true, limit: 10 })} search={adSearch(set?.name, set)} page="card" about={set ? { id: set.id, name: set.name, skip: p.id } : null} />
          <AdSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_CARD} />
          </div>
          <section id="worth" className="order-9 min-w-0 lg:order-none prose-site max-w-none scroll-mt-16 text-sm">
            <h2>Is {name} worth it?</h2>
            {/* Written from this product's own prices, stock and history (lib/buyer-read.ts, 2026-11-23 SEO quality pass). */}
            {read.map((t, k) => <p key={k}>{t}</p>)}
            <p className="text-muted">Prices from {SITE.stores.length} stores, TCGplayer and eBay are checked every day.</p>
          </section>
        </div>
      </div>
      {related.length > 0 && (
        <section>
          <h2 className="mb-4 font-display text-lg font-bold tracking-tight sm:text-xl">More from {set?.name}</h2>
          <TileGrid items={related} />
        </section>
      )}
      {/* The page's one ad block (owner, 2026-11-13): native and horizontal, below the price table and everything else; never beside a buy button. */}
      <CardStickyBuyBar offers={e.offers} productId={p.id} />
    </article>
  );
}
