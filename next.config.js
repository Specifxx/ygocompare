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
const CDN_PAGES = ["/premium/:tool", "/card/:slug", "/kit/:slug", "/sets/:slug", "/sealed/:type", "/games/:slug", "/kits/grade/:grade", "/preorders/:slug"];

// Sealed only (owner, 2026-11-06): the card hubs and card tools are gone; each old URL is a 301 to the nearest sealed
// page, so links and search results keep working. A single card's own URL (/card/<slug>) is redirected by its page
// (lib/card-redirects.ts), because the same route still serves every sealed product.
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
      "/**": ["./data/public/**/*", "./data/history/**/*", "./data/store-lows/**/*", "./data/amazon/*.json", "./data/amazon-live/*.json", "./data/redirects/*.json", "./data/shipping/borrowed.json"],
    },
  },
  async redirects() {
    return [
      // The Vercel project alias ygocompare.vercel.app 308s to https://ygocompare.com (AEO audit 2026-12-18: it answered 200, a
      // duplicate of the whole site). Only the project's own alias: deployment URLs keep serving for the deploy probes, and /api/* is
      // left alone so a webhook or eBay POST is never sent through a redirect. (Next anchors a host value: exact match only.)
      { source: "/", has: [{ type: "host", value: "ygocompare\\.vercel\\.app" }], destination: "https://ygocompare.com/", permanent: true },
      { source: "/:path((?!api/).+)", has: [{ type: "host", value: "ygocompare\\.vercel\\.app" }], destination: "https://ygocompare.com/:path", permanent: true },
      { source: "/deals", destination: "/tools/deal-finder", permanent: true },
      // The search has no page of its own; an assistant guesses this one. The words ride along (components/SealedSearch.tsx reads them).
      { source: "/search", destination: "/sealed", permanent: true },
      ...RETIRED.map((r) => ({ ...r, statusCode: 301 })),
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

// Traffic gate (owner, 19 Dec 2026): ads and pop-ups by consistent daily visitors, read once at build (traffic-gate.cjs).
const { trafficGateEnv } = require("./traffic-gate.cjs");
const trafficGateBase = module.exports;
module.exports = async (...args) => {
  const base = typeof trafficGateBase === "function" ? await trafficGateBase(...args) : trafficGateBase;
  const env = await trafficGateEnv("ygo");
  return { ...base, env: { ...(base.env || {}), ...env } };
};
// Tests and scripts that read the config's fields directly (redirects, headers) still find them.
if (typeof trafficGateBase === "object") Object.assign(module.exports, trafficGateBase);
