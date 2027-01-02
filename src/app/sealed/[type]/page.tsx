import { summaryOf } from "@/lib/data";
import { RegionLine } from "@/components/RegionLine";
import { TitleAds } from "@/components/TitleAds";
import { MoreRow } from "@/components/MoreRow";
import { abs } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import type { Metadata } from "next";
import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { SITE } from "@/site.config";
import { canon } from "@/lib/site";
import { sealedHubs } from "@/lib/hubs";
import { rankProducts } from "@/lib/home-demand";
import { PageFan } from "@/components/list/PageFan";
import { TypeArt } from "@/components/list/TypeArt";
import { FilterGrid } from "@/components/FilterGrid";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { AnswerLine } from "@/components/AnswerLine";
import { typeLine } from "@/lib/home-line";
import { afterFreeze } from "@/lib/after-freeze";
import { typeFaq, typeReleases } from "@/lib/type-list";
import { TypeFaq, TypeInOrder } from "@/components/TypeList";
import { SealedQuickBuy } from "@/components/SealedQuickBuy";
import { ebayButtonOf, popularCases } from "@/lib/case-list";
import { shortName } from "@/lib/names";
import { imageAt } from "@/lib/image";

export const dynamic = "force-dynamic"; // one CDN copy per URL (next.config.js CDN_PAGES), never ISR

const hub = (slug: string) => sealedHubs().find((h) => h.slug === slug) ?? null;

export function generateMetadata({ params }: { params: { type: string } }): Metadata {
  const h = hub(params.type);
  if (!h) return {};
  return {
    title: `${SITE.gameShort} ${h.label.toLowerCase()} — prices for every set`,
    description: `Compare prices for all ${h.items.length} ${SITE.game} ${h.label.toLowerCase()} across TCGplayer, eBay and ${SITE.stores.length} stores, most popular first.`,
    ...canon(`/sealed/${h.slug}`),
  };
}

// The minimal look (2026-11-13): the headline, one line, the other product types as a row of chips (the page's filters; they were
// a section under the grid), then every product of the type. Under them, since 2026-12-26, its releases in order (lib/type-list.ts).
export default function SealedHub({ params }: { params: { type: string } }) {
  const h = hub(params.type);
  if (!h) notFound();
  const items = h.items;
  const others = sealedHubs().filter((x) => x.slug !== h.slug);
  const releases = afterFreeze() ? typeReleases(items) : [];
  const inOrder = releases.length >= 10;
  return (
    <div className="flex flex-col gap-6">
      <header className="page-fan-host list-head">
        <PageFan srcs={rankProducts(items).slice(0, 12).map((p) => p.image)} />
        <Breadcrumbs items={[{ name: "Sealed", href: "/sealed" }, { name: h.label }]} />
        <h1 className="list-h1 font-display text-3xl font-bold tracking-tight sm:text-5xl">{SITE.gameShort} {h.label.toLowerCase()}</h1>
        {/* Today's price first (2026-12-22), then one line plus "How it works" (owner's UX review, 2026-11-23, P1 14). */}
        <AnswerLine lines={typeLine(items)} className="mt-3 max-w-3xl text-sm text-muted" />
        <p className="mt-1 text-sm text-muted">{h.items.length.toLocaleString()} products, most popular first.{inOrder && <> <a href="#in-order" className="link">In release order</a>.</>} <Link href="/methodology" className="link">How it works</Link></p>
        <RegionLine />
        <TitleAds />
      </header>
      {others.length > 0 && (
        <nav aria-label="Other product types">
          {/* One row that scrolls sideways at every width: a wrapping row changes its line count when the web font arrives. */}
          <MoreRow>
            <ul className="scroller type-row">
              <li>
                <Link href="/sealed" className="type-pill"><TypeArt />All sealed</Link>
              </li>
              {others.map((x) => (
                <li key={x.slug}>
                  <Link href={`/sealed/${x.slug}`} className="type-pill"><TypeArt type={x.slug} />{x.label}</Link>
                </li>
              ))}
            </ul>
          </MoreRow>
        </nav>
      )}
      {items.length > 0 && (
        <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: `${SITE.gameShort} ${h.label.toLowerCase()}`, numberOfItems: items.length, itemListElement: rankProducts(items).slice(0, 30).map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: abs(`/card/${p.slug}`) })) }} />
      )}
      {/* The big ticket cases with their buy buttons before the list (owner, 2026-12-31). */}
      {h.slug === "case" && <SealedQuickBuy title="Popular cases to buy today" from="big_cases" items={popularCases(8).map((p) => ({ id: p.id, slug: p.slug, name: shortName(p.name), image: imageAt(p.image, "200w"), best: summaryOf(p.id).best, stores: summaryOf(p.id).listedSources, ebay: ebayButtonOf(p) }))} />}
      <FilterGrid items={items} games noun={h.label.toLowerCase()} />
      {inOrder && <TypeInOrder hub={h} releases={releases} />}
      <TypeFaq hub={h} faq={typeFaq(h.slug, releases)} />
    </div>
  );
}
