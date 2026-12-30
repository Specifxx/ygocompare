import { TitleAds } from "@/components/TitleAds";
import Link from "@/components/Link";
import type { Metadata } from "next";
import { SITE } from "@/site.config";
import { dealRows } from "@/lib/tools";
import { shortName } from "@/lib/names";
import { DealFinder } from "./DealFinder";
import { ShareButton } from "@/components/ShareButton";
import { AnswerParts } from "@/components/AnswerLine";
import { dealLine } from "@/lib/home-line";
import { CORE_SALES, salesInSeason } from "@/lib/sale-seasons";
import { afterFreeze } from "@/lib/after-freeze";
import { todayIso } from "@/lib/preorders";

export const revalidate = 86400; // data only changes with a release (DECISIONS.md, "Vercel cost")
export const metadata: Metadata = {
  title: `${SITE.gameShort} Deal Finder — cards selling below market`,
  description: `Every in-stock ${SITE.game} card and sealed product listed below its TCGplayer market price at stores and on eBay, in the US, UK, Canada, Australia and Europe. Free, updated daily.`,
  // No `images` key: the sibling opengraph-image.tsx is the preview (more shareable artefacts, 2026-11-18).
  alternates: { canonical: "/tools/deal-finder" },
  openGraph: { type: "website", siteName: SITE.name, url: "/tools/deal-finder" },
  twitter: { card: "summary_large_image" },
};

export default function Page() {
  const rows = dealRows().map((r) => ({ ...r, name: shortName(r.name) }));
  const line = dealLine();
  const sales = afterFreeze() ? salesInSeason(CORE_SALES, todayIso()) : [];
  return (
    <div>
      <h1 className="page-h1">{SITE.gameShort} Deal Finder</h1>
      {line.length > 0 && <p data-answer="" className="page-sub"><AnswerParts parts={line} /></p>}
      <p className="page-sub">{rows.length} in-stock listings 8–60% under TCGplayer market right now. <Link href="/methodology" className="link">How it works</Link></p>
      <TitleAds />
      <ShareButton path="/tools/deal-finder" name={`${SITE.gameShort} Deal Finder`} medium="tool" text={`${rows.length} listings in stock below TCGplayer market today, on ${SITE.name}`} className="mt-3" />
      {/* The seasonal sale pages in season: this page is their way in (crawl audit, 2026-12-22: only the sitemap led to them). */}
      {sales.length > 0 && (
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {sales.map((s) => (
            <Link key={s.slug} href={`/${s.slug}`} className="link">{s.linkLabel}</Link>
          ))}
        </p>
      )}
      <DealFinder rows={rows} />
    </div>
  );
}
