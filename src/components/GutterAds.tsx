"use client";
// The side rails (owner, 2026-12-06: "a couple of cards or sealed products in rectangles on the left and right side that kinda blend
// into the background … the Ad disclosure in extremely small fine print … only where there is empty side space"). Two TCGplayer tiles
// on the left and two on the right of a wide window, from the import's own TCGplayer picks (lib/card-ads.ts: no request, no extra call).
//
//   • Only where it fits: from GUTTER_MIN px wide, sized to the empty space either side of the page's 1152px content (globals.css
//     `.gutter-ads`), never over the page column, the header or the footer. Absolutely placed in <main>, so nothing moves when it mounts (CLS 0).
//   • Browser only: nothing in the server HTML (no SEO change). No card, no border, no background: the tiles take the page's own text colour.
//   • Labelled "Ad" in tiny print, rel sponsored through /go under `gutter-tcg`. TCGplayer only.
//   • Never in the app (.capacitor-native). Static: nothing animates, opens or covers anything.
// ON since 2026-12-06 (owner). The eBay column of the earlier rail design is gone: both sides carry TCGplayer tiles.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { AdTile, CardAds } from "@/lib/card-ads";
import { goHref } from "@/lib/affiliate";
import { money } from "@/lib/format";
import { useRailTop } from "@/lib/use-rail-top";
import { useMarket } from "./ClientPrefs";
import { ADS_ON } from "@/lib/traffic-gate";

/** The narrowest window with room for a rail beside the page's 1152px content (about 144px each): 1440px laptops up. */
export const GUTTER_MIN = 1440;
/** Up to this many tiles before the split, popular first. */
export const GUTTER_TILES = 10;
/** Tiles per side. */
export const PER_SIDE = 5;

/** OFF (owner, 2026-12-21: side rails "too much of us, repels people"; 2026-12-22: "focus on maximising new users and retention ...
 *  people might find ads annoying so we wanna eliminate"). Missed on 21 Dec because YGO had just been restored as its own site.
 *  Code kept: set true to restore, only with the owner. */
/** ON again (owner, 2026-12-30: "Why are the TCGPlayer ads listings at the bottom of every page. They should be higher up or on the sides"; "for
 *  pages like the homepage … put it on the sides"). */
export const GUTTER_ADS_ON = (true) && ADS_ON; // traffic gate (owner, 19 Dec 2026)

export function GutterAds({ ads }: { ads: CardAds }) {
  if (!GUTTER_ADS_ON) return null;
  return <GutterAdsOn ads={ads} />;
}


/**
 * Most popular first at the top of BOTH rails (owner, 2026-12-08): the tiles come ranked (lib/card-ads.ts `sealedRailAds`) and are
 * dealt alternately, the best top left, the second top right, the third second left, and so on, up to PER_SIDE each. The banners are
 * off, so no tile is held back for them. Pure, for the tests.
 */
export function splitSides<T>(tiles: T[]): { left: T[]; right: T[] } {
  const left: T[] = [];
  const right: T[] = [];
  tiles.forEach((t, i) => {
    const side = i % 2 === 0 ? left : right;
    if (side.length < PER_SIDE) side.push(t);
  });
  return { left, right };
}

function GutterAdsOn({ ads }: { ads: CardAds }) {
  const [wide, setWide] = useState(false);
  const { market } = useMarket();
  useEffect(() => {
    if (document.documentElement.matches(".capacitor-native")) return;
    const mq = window.matchMedia(`(min-width: ${GUTTER_MIN}px)`);
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const top = useRailTop(wide, usePathname() || "/");
  if (!wide || top === null) return null;

  const tiles = ads.tcgplayer.filter((t) => t.image).slice(0, GUTTER_TILES);
  const { left, right } = splitSides(tiles);
  if (left.length < 1 || right.length < 1) return null;
  const us = market === "US";
  const price = (t: AdTile) => (us ? money(t.cents, t.currency) : `US${money(t.cents, t.currency)}`);
  const href = (t: AdTile) => goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, "gutter-tcg");
  return (
    <>
      <Rail side="left" tiles={left} price={price} href={href} top={top} />
      <Rail side="right" tiles={right} price={price} href={href} top={top} />
    </>
  );
}

function Rail({ side, tiles, price, href, top }: { side: "left" | "right"; tiles: AdTile[]; price: (t: AdTile) => string; href: (t: AdTile) => string; top: number }) {
  return (
    <div className={`gutter-ads gutter-ads-${side}`} data-ad="gutter" style={top ? { top } : undefined}>
      <p className="gutter-ad-label">Ad</p>
      <ul role="list" className="gutter-list">
        {tiles.map((t) => (
          <li key={t.id}>
            <a href={href(t)} rel="sponsored nofollow noopener" target="_blank" className="group block" title={`${t.name} · ${price(t)}`}>
              <span className="relative block aspect-[3/4] w-full overflow-hidden rounded-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.image!} alt={t.name} width={160} height={213} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain opacity-90 transition-opacity group-hover:opacity-100" />
              </span>
              <span className="mt-1 line-clamp-1 block text-[11px] leading-4 opacity-70">{t.name}</span>
              <span className="block text-xs font-semibold tabular-nums opacity-80">{price(t)}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
