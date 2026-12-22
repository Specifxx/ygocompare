"use client";
// The banner of every page that mounts none of its own (account, profile, Premium, watches, collection, giveaway, guides, About…),
// drawn from the layout so no page is left without ads (owner, 2026-12-02). Nothing here depends on who is visiting: no session,
// no Premium flag, no path list of pages to hide (lib/ad-pages.ts only says which pages already carry their own banner).
import { usePathname } from "next/navigation";
import { InlineAds, type InlineSearch } from "./InlineAds";
import type { CardAds } from "@/lib/card-ads";
import { pageOwnsBanner } from "@/lib/ad-pages";
import { ADS_ON } from "@/lib/traffic-gate";

/** OFF since 2026-12-03 (owner: "remove any of the other ads that aren't getting clicks"): under the bar of 2 clicks per 100 viewers or A$20 a week outside a sale. DECISIONS.md, 2026-12-03. */
export const LAYOUT_BANNER_ON = (false) && ADS_ON; // traffic gate (owner, 19 Dec 2026)

export function LayoutBanner(props: { ads: CardAds; search: InlineSearch }) {
  if (!LAYOUT_BANNER_ON) return null;
  return <LayoutBannerOn {...props} />;
}

function LayoutBannerOn({ ads, search }: { ads: CardAds; search: InlineSearch }) {
  if (pageOwnsBanner(usePathname())) return null;
  return (
    <div className="page pb-6">
      <InlineAds ads={ads} search={search} page="site" />
    </div>
  );
}
