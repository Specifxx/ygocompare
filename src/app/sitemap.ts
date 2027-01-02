import type { MetadataRoute } from "next";
import { historyOf, meta, products, productsInSet, refCents, setById, summaryOf } from "@/lib/data";
import { posts } from "@/lib/posts";
import { preorderSetList, sealedHubs, sealedSets } from "@/lib/hubs";
import { preorderPath } from "@/lib/preorders";
import { SITE_URL } from "@/lib/site";
import type { Product } from "@/lib/site-types";
import { newestDate, offeredToGoogle } from "@/lib/sitemap-rules";
import { productLastmod } from "@/lib/sitemap-lastmod";
import { creatorsOn } from "@/lib/creators";
import { productAsksIndex, setPageAsksIndex } from "@/lib/index-asks";
import { withoutOffSeasonSales } from "@/lib/sale-seasons";

export const revalidate = 86400;

// Sealed only (owner, 2026-11-06): the sitemap lists the strong pages and nothing else. The home page, the sealed
// hubs, every set that has sealed product, the pre-order pages, the guides and the few pages people search for, and
// each sealed product page that asks to be indexed (a reference price or a listing, or an upcoming set; never a pack
// insert: lib/indexing.ts). No card URL, no card hub and no retired tool: those 301 (next.config.js,
// lib/card-redirects.ts).
// Pages whose words do not change with the day's prices carry no lastmod: dating them "today" on every build is the
// re-dating to look fresh that Google's guidance calls search-engine-first (search-engine-first audit, 2026-11-19).
const PROSE_PAGES = new Set(["/about", "/methodology", "/list-your-store", "/advertise", "/how-we-pick-stores", "/creators", "/embed", "/tools/selling-fees"]);

export default function sitemap(): MetadataRoute.Sitemap {
  const at = meta()?.updatedAt ? new Date(meta()!.updatedAt) : new Date();
  const today = new Date().toISOString().slice(0, 10);
  // A product is dated the day its price last moved, a set or a kind of product by its newest product (lib/sitemap-rules.ts).
  const changed = (p: Product) => productLastmod(historyOf(p), at);
  const dated = (items: readonly Product[]) => {
    const d = newestDate(items.map(changed));
    return d ? { lastModified: d } : {};
  };
  const fixed = ["", "/sealed", "/sets", "/releases", "/market", "/preorders", "/events", "/tools/deal-finder", "/tools/is-this-a-good-price", "/tools", "/tools/selling-fees", "/movers", "/price-report", "/black-friday", "/cyber-monday", ...withoutOffSeasonSales(["/boxing-day", "/january-sales"], today), "/daily", "/blog", "/stores", "/about", "/methodology", "/how-we-pick-stores", "/list-your-store", "/advertise", ...(creatorsOn() ? ["/creators"] : [])];
  return [
    ...fixed.map((p) => ({ url: `${SITE_URL}${p}`, ...(PROSE_PAGES.has(p) ? {} : { lastModified: at }), changeFrequency: "daily" as const, priority: p === "" ? 1 : 0.8 })),
    ...sealedHubs().map((h) => ({ url: `${SITE_URL}/sealed/${h.slug}`, ...dated(h.items), changeFrequency: "daily" as const, priority: 0.8 })),
    ...preorderSetList().map((s) => ({ url: `${SITE_URL}${preorderPath(s)}`, ...dated(productsInSet(s.id)), changeFrequency: "daily" as const, priority: 0.8 })),
    ...sealedSets().filter(setPageAsksIndex).map((s) => ({ url: `${SITE_URL}/sets/${s.slug}`, ...dated(productsInSet(s.id)), priority: 0.7 })),
    ...posts().map((p) => ({ url: `${SITE_URL}/blog/${p.slug}`, lastModified: new Date(p.updated ?? p.date), priority: 0.6 })),
    ...products()
      .filter(productAsksIndex)
      .map((p) => ({ url: `${SITE_URL}/card/${p.slug}`, ...dated([p]), priority: 0.6 })),
  ].filter((e) => offeredToGoogle(new URL(e.url).pathname, today));
}
