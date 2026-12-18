// /og/p/<slug>: a sealed product's link preview with its own photo (owner, 2026-12-18: "good link thumbnails for these new websites
// so we grow our first user base"; MTG Compare's and DexCompare's photo card of 2026-12-09, Reddit link posts show only the title and
// this picture). The photo on a white plate on the left; on the right the site's name, the product, the cheapest in-stock STORE price
// in the US (never eBay, TCGplayer or Amazon, never converted) and that store, and how many stores have it in stock. No store in stock:
// no price at all, never an invented one.
//
// Drawn per request from the public data files and kept by Vercel's CDN for a week (force-dynamic + CDN headers: never ISR, so no
// ISR writes, the cost that took photos off the old card image on 2026-11-08). Only links someone shares are ever fetched. A photo
// that fails draws the text card and is held one minute, so Reddit's crawler (it freezes the first thumbnail) gets the photo next time.
import { ImageResponse } from "next/og";
import { SITE } from "@/site.config";
import { priceOf, productBySlug, refCents, setById } from "@/lib/data";
import { money } from "@/lib/format";
import { shortName } from "@/lib/names";
import { storeName } from "@/lib/share";
import { ogPhoto } from "@/lib/og-photo";
import type { Offer } from "@/lib/site-types";

export const dynamic = "force-dynamic";

const CDN = "public, s-maxage=604800, stale-while-revalidate=86400";
const MISSED = "public, s-maxage=60";
const SIZE = { width: 1200, height: 630 };
const PLATE = 534;
const NOT_STORES = new Set(["ebay", "tcgplayer", "amazon"]);

/** The cheapest in-stock store offer in the US and how many stores have it in stock (eBay, TCGplayer and Amazon never count). */
export function cheapestStore(offers: readonly Offer[]): { best: Offer | null; stores: number } {
  const open = offers.filter((o) => o.market === "US" && o.inStock && o.cents > 0 && !NOT_STORES.has(o.source) && o.currency === "USD");
  open.sort((a, b) => a.cents - b.cents);
  return { best: open[0] ?? null, stores: new Set(open.map((o) => o.source)).size };
}

/** The photo at a rendition big enough for the plate: TCGplayer's 1000-pixel square, a Shopify file 700 pixels wide. */
function plateUrl(url: string): string {
  if (/tcgplayer-cdn\.tcgplayer\.com\/product\//.test(url)) return url.replace(/_(in_\d+x\d+|\d+w)\.(jpg|png)$/, "_in_1000x1000.jpg");
  if (/cdn\.shopify\.com\//.test(url) || url.includes("/cdn/shop/")) {
    const u = new URL(url);
    u.searchParams.set("width", "700");
    return u.toString();
  }
  return url;
}

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  const p = productBySlug(params.slug);
  const t = SITE.theme;
  const { best, stores } = p ? cheapestStore(priceOf(p.id).offers) : { best: null, stores: 0 };
  const photo = p?.image ? await ogPhoto(plateUrl(p.image)) : null;
  const name = p ? cut(shortName(p.name), 78) : SITE.name;
  const sub = p ? setById(p.setId)?.name ?? "" : SITE.tagline;
  const ref = p ? refCents(p.id) : null;
  const size = name.length <= 30 ? 52 : name.length <= 52 ? 44 : 38;
  const priceBlock = best ? (
    <div style={{ display: "flex", flexDirection: "column", marginTop: 26 }}>
      <div style={{ display: "flex", fontSize: 24, color: "#cfd6e6" }}>Cheapest store price today</div>
      <div style={{ display: "flex", marginTop: 6 }}>
        <div style={{ display: "flex", padding: "4px 20px", borderRadius: 18, background: t.brand, color: "#fff", fontSize: 76, fontWeight: 800 }}>{money(best.cents, best.currency)}</div>
      </div>
      <div style={{ display: "flex", fontSize: 28, marginTop: 8 }}>{`at ${cut(storeName(best), 30)}`}</div>
    </div>
  ) : (
    <div style={{ display: "flex", fontSize: 30, color: "#cfd6e6", marginTop: 26 }}>{ref ? `TCGplayer market ${money(ref)} · every store compared` : "Every store's price, compared"}</div>
  );
  const foot = stores >= 2 ? `${stores} US stores in stock · checked daily` : "US, UK, Canada and Australia · checked daily";
  const res = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: t.pageDark, color: "#fff", padding: 48, fontFamily: "sans-serif" }}>
        {photo && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: PLATE, height: PLATE, flexShrink: 0, borderRadius: 32, background: "#ffffff" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt={name} width={PLATE - 40} height={PLATE - 40} style={{ width: PLATE - 40, height: PLATE - 40, objectFit: "contain" }} />
          </div>
        )}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", marginLeft: photo ? 44 : 40, flex: 1 }}>
          <div style={{ display: "flex", fontSize: 30, color: t.brandLight, fontWeight: 700 }}>{SITE.name}</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: photo ? size : size + 14, fontWeight: 800, lineHeight: 1.08 }}>{name}</div>
            {sub && <div style={{ display: "flex", fontSize: 26, color: "#a9b4cc", marginTop: 8 }}>{cut(sub, 48)}</div>}
            {priceBlock}
          </div>
          <div style={{ display: "flex", fontSize: 24, color: "#cfd6e6" }}>{foot}</div>
        </div>
      </div>
    ),
    SIZE,
  );
  const missed = !!p?.image && !photo;
  res.headers.set("Cache-Control", missed ? "public, max-age=60" : "public, max-age=3600");
  res.headers.set("CDN-Cache-Control", missed ? MISSED : CDN);
  res.headers.set("Vercel-CDN-Cache-Control", missed ? MISSED : CDN);
  return res;
}
