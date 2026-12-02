"use client";
// The banner of every page that mounts none of its own (account, profile, Premium, watches, collection, giveaway, guides, About…),
// drawn from the layout so no page is left without ads (owner, 2026-12-02). Nothing here depends on who is visiting: no session,
// no Premium flag, no path list of pages to hide (lib/ad-pages.ts only says which pages already carry their own banner).
import { usePathname } from "next/navigation";
import { InlineAds, type InlineSearch } from "./InlineAds";
import type { CardAds } from "@/lib/card-ads";
import { pageOwnsBanner } from "@/lib/ad-pages";

export function LayoutBanner({ ads, search }: { ads: CardAds; search: InlineSearch }) {
  if (pageOwnsBanner(usePathname())) return null;
  return (
    <div className="page pb-6">
      <InlineAds ads={ads} search={search} page="site" />
    </div>
  );
}
