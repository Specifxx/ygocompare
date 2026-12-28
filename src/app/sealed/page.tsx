import { MoreRow } from "@/components/MoreRow";
import type { Metadata } from "next";
import { SITE } from "@/site.config";
import { canon } from "@/lib/site";
import { byValue, products } from "@/lib/data";
import { rankProducts } from "@/lib/home-demand";
import { InlineAds } from "@/components/InlineAds";
import { adSearch, pageAds } from "@/lib/card-ads";
import { SEALED_ORDER as ORDER, SEALED_PLURAL as PLURAL, sealedHref } from "@/lib/hubs";
import Link from "@/components/Link";
import { PageFan } from "@/components/list/PageFan";
import { TypeArt } from "@/components/list/TypeArt";
import { TileGrid } from "@/components/ProductTile";
import { SealedSearch } from "@/components/SealedSearch";
import { AnswerLine } from "@/components/AnswerLine";
import { homeLine } from "@/lib/home-line";

export const revalidate = 86400; // data only changes with a release (DECISIONS.md, "Vercel cost")
export const metadata: Metadata = {
  title: `${SITE.gameShort} booster box prices — cheapest sealed product`,
  description: `Compare ${SITE.game} booster box, booster pack, starter deck and sealed product prices across TCGplayer, eBay and ${SITE.stores.length} stores.`,
  ...canon("/sealed"),
};


// The minimal look (2026-11-13): the headline, one line, the product types as a row of chips (the page's filters: each goes to its
// own page), then the products, the newest sets first within each type.
export default function Sealed() {
  const sealed = products().filter((p) => p.kind === "sealed");
  const groups = ORDER.map((t) => ({ t, items: byValue(sealed.filter((p) => p.sealedType === t)) })).filter((g) => g.items.length);
  const types = groups.filter((g) => sealedHref(g.t));
  return (
    <div className="flex flex-col gap-8 sm:gap-16">
      <header className="page-fan-host list-head">
        <PageFan srcs={rankProducts(groups.flatMap((g) => g.items)).slice(0, 12).map((p) => p.image)} />
        <h1 className="list-h1 font-display text-3xl font-bold tracking-tight sm:text-5xl">{SITE.gameShort} booster box and sealed prices</h1>
        <AnswerLine lines={homeLine()} className="mt-3 max-w-3xl text-sm text-muted" />
        <p className="mt-1 text-sm text-muted">The most popular products of each type. <Link href="/methodology" className="link">How it works</Link></p>
      </header>
      <div>
        {types.length > 1 && (
          <nav aria-label="Product types">
            {/* One row that scrolls sideways at every width: a wrapping row changes its line count when the web font arrives. */}
            <MoreRow>
              <ul className="scroller type-row">
                {types.map((g) => (
                  <li key={g.t}>
                    <Link href={sealedHref(g.t)!} className="type-pill">
                      <TypeArt type={g.t} />
                      {PLURAL[g.t] ?? g.t} <span className="tabular text-xs text-faint">{g.items.length}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </MoreRow>
          </nav>
        )}
        <div className="mt-3">
          <SealedSearch placeholder={`Search sealed: a set, a code or “booster box”`} />
        </div>
      </div>
      {groups.map((g) => {
        const href = sealedHref(g.t);
        return (
          <section key={g.t} className="type-shelf">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
              <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{PLURAL[g.t] ?? g.t}</h2>
              {href && (
                <Link href={href} className="-my-2 inline-flex min-h-10 shrink-0 items-center text-sm font-semibold text-muted transition-colors hover:text-ink">
                  All {g.items.length} →
                </Link>
              )}
            </div>
            <TileGrid items={rankProducts(g.items).slice(0, 10)} />
          </section>
        );
      })}
      {/* Ads sit below the page's own content, never above it (2026-11-19, core-update quality pass). */}
      <InlineAds ads={pageAds({ kind: "sealed", limit: 10 })} search={adSearch()} page="sealed" />
    </div>
  );
}
