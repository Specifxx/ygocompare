/** @type {import('next').NextConfig} */
// Cost notes (mirrors Rift Compare, DECISIONS.md "Cached pages refresh every 6
// to 24 hours"): public pages read committed JSON under data/, never the
// database, so the data files must ship with every server function.
// One CDN copy per catalogue URL (owner, 2026-11-04, the engine port; MTG Compare and OP Compare did the same on
// 2026-10-17, when ISR writes were the largest line of the bill): the card, kit, set, sealed, hub and pre-order pages are
// `dynamic = "force-dynamic"` and Vercel's CDN keeps each rendered copy for a day, serving it stale for another day while one
// render refreshes it. No ISR write, no data-cache entry per page, nothing prerendered at build. The header never covers
// /go (a redirect per click) or /api.
const CDN_CACHE = "public, s-maxage=86400, stale-while-revalidate=86400";
const CDN_PAGES = ["/card/:slug", "/kit/:slug", "/sets/:slug", "/sealed/:type", "/games/:slug", "/kits/grade/:grade", "/preorders/:slug"];

// Sealed only (owner, 2026-11-06): the card hubs and card tools are gone; each old URL is a 301 to the nearest sealed
// page, so links and search results keep working. A single card's own URL (/card/<slug>) is redirected by its page
// (lib/card-redirects.ts), because the same route still serves every sealed product.
// YGO Compare merged into TCG Prices (owner, 2026-12-09): the frozen page map, and the paths that stay on this host.
// account-service/ and account/verify stay so the alert and sign-in links already emailed keep working.
const MERGE = require("./data/redirects/tcgprices.json");
const mergedUrl = (p) => `${MERGE.host}${MERGE.paths[p] ?? p}`;
const STAYS = ["card/", "api/", "_next/", "account-service/", "account/verify", "alert-feed\\.json$", "robots\\.txt$", "sitemap\\.xml$", "ads\\.txt$", "indexnow-key\\.txt$", "go$"].join("|");

const RETIRED = [
  { source: "/cards", destination: "/sealed" },
  { source: "/cards/rarity/:path*", destination: "/blog/yu-gi-oh-rarities-explained" },
  { source: "/cards/:path*", destination: "/sealed" },
  { source: "/tools/rising", destination: "/tools" },
  { source: "/tools/demand", destination: "/tools" },
  { source: "/tools/trade", destination: "/tools" },
  { source: "/list", destination: "/sealed" },
  // Guides that were card price tables (each set's most valuable cards, the chase-rarity era, the most expensive cards,
  // attributes by price) go to the set's sealed page or the sealed hub.
  { source: "/blog/beyond-the-brave-most-valuable-cards", destination: "/sets/beyond-the-brave" },
  { source: "/blog/chaos-origins-most-valuable-cards", destination: "/sets/chaos-origins" },
  { source: "/blog/battles-of-legend-glorious-gallery-most-valuable-cards", destination: "/sets/battles-of-legend-glorious-gallery" },
  { source: "/blog/blazing-dominion-most-valuable-cards", destination: "/sets/blazing-dominion" },
  { source: "/blog/rarity-collection-5-most-valuable-cards", destination: "/sets/rarity-collection-5" },
  { source: "/blog/burst-protocol-most-valuable-cards", destination: "/sets/burst-protocol" },
  { source: "/blog/phantom-revenge-most-valuable-cards", destination: "/sets/phantom-revenge" },
  { source: "/blog/doom-of-dimensions-most-valuable-cards", destination: "/sets/doom-of-dimensions" },
  { source: "/blog/justice-hunters-most-valuable-cards", destination: "/sets/justice-hunters" },
  { source: "/blog/duelists-advance-most-valuable-cards", destination: "/sets/duelists-advance" },
  { source: "/blog/battles-of-legend-monster-mayhem-most-valuable-cards", destination: "/sets/battles-of-legend-monster-mayhem" },
  { source: "/blog/alliance-insight-most-valuable-cards", destination: "/sets/alliance-insight" },
  { source: "/blog/supreme-darkness-most-valuable-cards", destination: "/sets/supreme-darkness" },
  { source: "/blog/rage-of-the-abyss-most-valuable-cards", destination: "/sets/rage-of-the-abyss" },
  { source: "/blog/yu-gi-oh-quarter-century-to-starlight-era", destination: "/sealed/booster-box" },
  { source: "/blog/most-expensive-yu-gi-oh-cards", destination: "/sealed" },
  { source: "/blog/yu-gi-oh-attributes-and-monster-types-by-price", destination: "/sealed" },
];

module.exports = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // Card art is served straight from TCGplayer's CDN at the size we ask for;
    // Vercel image optimisation is billed per source image, so it stays off.
    unoptimized: true,
  },
  experimental: {
    outputFileTracingIncludes: {
      // data/amazon: ASINs from the daily refresh; data/amazon-live: the prices this build fetched (lib/amazon-live.ts).
      "/**": ["./data/public/**/*", "./data/history/**/*", "./data/store-lows/**/*", "./data/amazon/*.json", "./data/amazon-live/*.json", "./data/redirects/*.json"],
    },
  },
  async redirects() {
    // Merged into TCG Prices (owner, 2026-12-09; DECISIONS.md): every page 301s, in one hop, to the TCG Prices page that
    // serves it now. The retired and mapped pages first (data/redirects/tcgprices.json, frozen), then the routes TCG Prices
    // has no twin for, then every other path to the same path there. /card/<slug> is left to the card page (a retired single
    // is looked up there, lib/merged.ts). The price-alert feed RiftCompare reads, the eBay deletion hook, the emailed
    // alert and sign-in links and the other endpoints stay here.
    const hub = mergedUrl("/sealed");
    return [
      { source: "/deals", destination: mergedUrl("/tools/deal-finder"), statusCode: 301 },
      ...RETIRED.map((r) => ({ source: r.source, destination: mergedUrl(r.destination), statusCode: 301 })),
      // Not the map's /card/ entries (1,346 of its 2,037): with them this list was 2,074 rules, over Vercel's limit of routes
      // per deployment, and the release would not have built. The card page redirects those from the same map (lib/merged.ts).
      ...Object.entries(MERGE.paths).filter(([source]) => !source.startsWith("/card/")).map(([source, to]) => ({ source, destination: `${MERGE.host}${to}`, statusCode: 301 })),
      ...["/games/:path*", "/sets/:path*", "/sealed/:path*", "/preorders/:path*", "/forum/:path*", "/forum", "/kit/:path*", "/kits/:path*", "/kits", "/creators"].map((source) => ({ source, destination: hub, statusCode: 301 })),
      { source: "/blog/:path*", destination: mergedUrl("/blog"), statusCode: 301 },
      { source: `/:path((?!${STAYS}).+)`, destination: `${MERGE.host}/:path`, statusCode: 301 },
    ];
  },
  // The shared account and alert service, on THIS site's own address (owner, 2026-11-19: sign-in never sends a visitor to another
  // site). Vercel proxies these three paths to the service; the browser's address bar never leaves this site. Only these paths.
  async rewrites() {
    return [
      { source: "/account-service/alerts/:path(confirm|manage|unsubscribe)", destination: "https://riftcompare.com/api/sister-alerts/:path" },
      { source: "/account-service/oauth/:provider(google|discord)", destination: "https://riftcompare.com/api/sister-premium/oauth/:provider" },
      { source: "/account-service/oauth/:provider(google|discord)/callback", destination: "https://riftcompare.com/api/auth/oauth/:provider/callback" },
    ];
  },
  async headers() {
    return [
      ...CDN_PAGES.map((source) => ({ source, headers: [{ key: "Vercel-CDN-Cache-Control", value: CDN_CACHE }] })),
      // /giveaway rolls to the next round and shows the winner by itself (owner, 2026-12-03): force-dynamic, held six hours by the CDN.
      { source: "/giveaway", headers: [{ key: "Vercel-CDN-Cache-Control", value: "public, s-maxage=21600, stale-while-revalidate=86400" }] },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};
