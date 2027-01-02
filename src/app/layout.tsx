import { KEEP_PAGE_SCRIPT } from "@/lib/keep-page";
import { SiteSponsorAds } from "@/components/advertise/SiteSponsorAds";
import { BX_BOOT_SCRIPT } from "@/lib/bx-boot";
import { BxTracker } from "@/components/BxTracker";
import { NavBoost } from "@/components/NavBoost";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { HumanAnalytics } from "@/components/HumanAnalytics";
import "./globals.css";
// The home page's ads (components/HomeAdsKit.tsx).
import "@/components/home-ads.css";
import "@/components/plans/plans.css";
import "@/components/plans/member.css";
// The cart list's styles (components/cart): imported here, never from a component, so node tests can load them.
import "@/components/cart/cart.css";
import "@/components/cart/cart-drawer.css";
import "@/components/vault/vault.css";
import "@/components/vault/board.css";
import "@/components/site-reviews/site-reviews.css";
// The site's own look on top of the shared one (src/content/site.css; empty on a site that needs none).
import "@/content/site.css";
import "@/components/plans/day-bar.css";
import { SITE_ROBOTS } from "@/lib/google-site";
import { SITE } from "@/site.config";
import { BottomNav } from "@/components/BottomNav";
import { SITE_URL } from "@/lib/site";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";
import { CHRISTMAS_FESTIVE_LAYER, SEASON_BOOT_SCRIPT } from "@/lib/season";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PreorderStrip } from "@/components/PreorderStrip";
import { HolidayStrip } from "@/components/HolidayStrip";
import { holidayNav, offerBarSeason } from "@/lib/holiday-nav";
import { PrefsProvider } from "@/components/ClientPrefs";
import { QuickView } from "@/components/QuickView";
import { RateCard } from "@/components/site-reviews/RateCard";
import { SignInCorner } from "@/components/account/SignInCorner";
import { BuyClickTracker } from "@/components/BuyClickTracker";
import { ReturnNudge } from "@/components/ReturnNudge";
import { LeaveNudge } from "@/components/LeaveNudge";
import { ImageFallback } from "@/components/ImageFallback";
import { ShareArrival } from "@/components/ShareArrival";
import { DockAds } from "@/components/DockAds";
import { GutterAds } from "@/components/GutterAds";
import { SITE_TAKEOVER_ON, SiteTakeover } from "@/components/SiteTakeover";
import { SuggestedForYou } from "@/components/SuggestedForYou";
import { PhoneTcgProvider } from "@/components/PhoneTcgAds";
import { adSearch, pageAds, pageRailAds } from "@/lib/card-ads";
import { HeavyPopups } from "@/components/heavy/HeavyAds";
import { AD_HEAVY } from "@/lib/ad-heavy";
import { LayoutBanner } from "@/components/LayoutBanner";
import { ReturnBeacon } from "@/components/ReturnBeacon";
import { SinceLastVisit } from "@/components/SinceLastVisit";

const VA_QUEUE = "(function(){try{window.va=window.va||function(){(window.vaq=window.vaq||[]).push([].slice.call(arguments))};}catch(e){}})();";

// The engine's two faces (DexCompare and MTG Compare: Bricolage Grotesque for headings, Inter for text), bundled as the latin
// subsets of the variable fonts (OFL, src/app/fonts): no font request at build or at runtime. Display is optional, not swap:
// both faces are preloaded, so a warm visit renders in them from the first paint, and a slow first visit keeps the size-adjusted
// fallback for that page instead of re-wrapping every line when the font lands (MTG Compare measured CLS 0.209 with swap).
const display = localFont({
  src: [{ path: "./fonts/BricolageGrotesque-latin.woff2", weight: "600 800" }],
  variable: "--font-display",
  display: "optional",
});
const sans = localFont({
  src: [{ path: "./fonts/Inter-latin.woff2", weight: "100 900" }],
  variable: "--font-sans",
  display: "optional",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE.name} — ${SITE.tagline}`, template: `%s | ${SITE.name}` },
  description: SITE.description,
  keywords: SITE.keywords,
  applicationName: SITE.name,
  openGraph: { type: "website", siteName: SITE.name, url: "/" },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/", types: { "application/rss+xml": "/feed.xml" } },
  // Large image previews and full snippets in Google (Search, Discover, Images), as RiftCompare does.
  // A page that sets its own `robots` (noindex) replaces this whole object.
  robots: SITE_ROBOTS,
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } : undefined,
  },
};

// Dark by default (lib/theme.ts); the browser bar follows the default, not a saved light choice.
export const viewport: Viewport = { themeColor: "#0c0a14", colorScheme: "dark light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // The side rails' sealed tiles, most popular first: the rails and the phone TCGplayer strip (PhoneTcgAds) read the same list.
  const railTiles = pageRailAds(14);
  return (
    // The boot scripts stamp data-theme and data-season on this element before React hydrates; React must not report that.
    <html lang="en" className={`${display.variable} ${sans.variable}`} data-festive={CHRISTMAS_FESTIVE_LAYER ? "on" : undefined} suppressHydrationWarning>
      <head>
        {/* A script file that fails to load never blanks the page (lib/keep-page.ts): first, so it hears every failure. */}
        <script dangerouslySetInnerHTML={{ __html: KEEP_PAGE_SCRIPT }} />
        {/* Boxes and cases programme holdout (lib/bx-boot.ts): 80% on, 20% hold, from 22 Dec; `bx-only` blocks hide for the hold. The
            Vercel queue first, so an event sent on mount is never dropped. */}
        <script dangerouslySetInnerHTML={{ __html: VA_QUEUE + BX_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT + SEASON_BOOT_SCRIPT }} />
        <link rel="preconnect" href="https://tcgplayer-cdn.tcgplayer.com" />
        {/* Impact's verifier reads the tag exactly as it issues it: `value`, not `content`. */}
        {SITE.impactSiteVerification && <meta name="impact-site-verification" {...{ value: SITE.impactSiteVerification }} />}
        {/* No AdSense (owner, 2026-11-18: AdSense is off). The loader cost phones ~180 KB of script and ~300 ms of blocking time even with no unit on the page. */}
      </head>
      <body className="flex min-h-screen flex-col font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2">
          Skip to content
        </a>
        {/* Clicks that feel instant on the real URLs: intent prefetch, the main tabs warmed when idle, a line on tap. */}
        <NavBoost warm={["/", "/sealed", "/sets", "/tools/deal-finder"]} />
        <PrefsProvider>
          <Header />
          {/* ONE line under the header at most (the minimal look, 2026-11-13: two promo bars sat above every headline): the sale's
              in season, else the open pre-order's. The other keeps its link on every page in the header's Deals menu (lib/nav.ts). */}
          {holidayNav() || offerBarSeason() ? <HolidayStrip /> : <PreorderStrip />}
          {/* ONE navigation since 2026-11-13 (owner: "we're making things too complicated"): the header. The sidebar that repeated
              its menus down the left of every desktop page is gone; the page is one centred column (tailwind.config.ts max-w-page). */}
          {/* Retention lever 2 (2026-11-18): a returning visitor's first page of a day, only when something they looked at is cheaper. */}
          {SITE.priceAlerts && <SinceLastVisit wrap="page" />}
          {/* The heavy test's banner pair at the TOP of every page is gone (owner, 2026-11-23 UX review, P0 6: about 200px of header
              before the title; ads below content). The pair stays below the content, as on every site. */}
          <main id="main" className="relative min-w-0 flex-1">
            <PhoneTcgProvider tiles={railTiles.tcgplayer}>
              <div className="page py-6">{children}</div>
            </PhoneTcgProvider>
            {/* The side rails (owner, 2026-12-06): two labelled TCGplayer tiles in each empty side of a wide window, from 1440px. */}
            <LayoutBanner ads={pageAds({ limit: 10 })} search={adSearch()} />
            <GutterAds ads={railTiles} />
          </main>
          {/* Advertisers' box (owner, 2026-12-07): approved company ads, drawn in the browser; nothing while there are none. */}
          <SiteSponsorAds />
          <Footer />
          {/* The takeover pop-up (owner, 2026-12-16; back with the site 2026-12-18): browser only, never Premium (SiteTakeover.tsx). */}
          <SiteTakeover sealed={railTiles.tcgplayer} tcgAll={adSearch().tcgplayerUrl} />
          {/* "Suggested for you" (owner, 2026-12-28): browser only, never Premium, behind the traffic gate (lib/suggest-panel.ts). */}
          <SuggestedForYou />
          <QuickView />
          {/* Rate us (owner, 2026-11-03): the corner card, asking only after real use; RiftCompare keeps the ratings. */}
          <RateCard />
          {/* The phone dock (the side rails are gone, owner 2026-11-13): eBay and TCGplayer tiles along the foot of a narrow screen, after a scroll. */}
          {/* Every page carries the dock and pop-up, whoever is visiting: Premium, account, sign-in, collection, watches and giveaway
              pages too (owner, 2026-12-02; the 2026-11-19 ad-free pages are gone). */}
          <DockAds ads={pageAds({ limit: 10 })} />
          {AD_HEAVY && !SITE_TAKEOVER_ON && <HeavyPopups tiles={pageAds({ limit: 10 }).tcgplayer} tcgplayerUrl={adSearch().tcgplayerUrl} />}
          {/* The phone bottom nav (BottomNav.tsx, owner 2026-11-18): SITE.bottomNav "optin" (?bn=1 only), "on" or "off" (the rollback). */}
          {(SITE.bottomNav ?? "off") !== "off" && <BottomNav mode={SITE.bottomNav ?? "off"} />}
        </PrefsProvider>
        <HumanAnalytics />
        <BuyClickTracker />
        <ReturnNudge />
        <SignInCorner />
        <LeaveNudge />
        <ShareArrival />
        <ReturnBeacon />
        <BxTracker />
        <ImageFallback />
      </body>
    </html>
  );
}
