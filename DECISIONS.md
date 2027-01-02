# Decisions

Newest at the bottom. Each entry: what was decided, why, and what it replaced.

The entries dated 2026-10-25 come with the engine from Gundam Compare
(`Specifxx/GundamCompare`), which YGO Compare runs unchanged; they explain
the engine. YGO Compare's own entries start on 2026-10-26.

## Launch architecture: the Rift Compare playbook, rebuilt lean — 2026-10-25

**Owner:** "I want now expand to Lorcana Compare and Gundam Compare … design the
website in the exact same way as Rift Compare and OP Compare … minimize costs
in Vercel, the optimizations that Rift Compare has."

**Not a fork.** Rift Compare's repo is ~1,000 source files, most of them
Riftbound-specific (Radiance, legends, runes, its arcade). Forking would carry
all of that and its Neon history. Instead one engine was written for both new
sites, keeping Rift's decisions rather than its code:

* **Public data in files, not Neon** (Rift's `PUBLIC_DATA_MODE=files`, here the
  only mode). The daily import writes `data/public/*.json` and per-set history
  files; pages read them. Neon carries accounts, alerts and clicks only.
* **One build a day.** Rift's `[deploy]` subject gate, unchanged. The daily data
  commit is the release; `production-deploy.yml` is the fallback/manual button.
* **Nothing prerendered at build, revalidate ≥ 6 hours** (Rift, DECISIONS
  2026-09-11 and 2026-10-14).
* **Halloween theme** from Rift's `lib/season.ts`: visitor-local window
  16–31 October, stamped before paint, so ISR caching cannot keep it on into
  November.
* **Affiliate accounts shared with Rift:** the same eBay Partner Network
  campaign and TCGplayer Impact link, with a per-site `customid`/`subId`.

## eBay: 2,500 calls a day, nothing under $20, value × demand × staleness — 2026-10-25

**Owner:** "you have a 2,500 quota for each of the websites because we're
splitting the quota … don't use it for anything that's under $20 … think about
a good strategy depending on the demand and the popularity."

Both sites use one eBay app (5,000/day). Each site counts its own calls and
stops at 2,500, and also never spends below the app's live remaining count
minus a reserve of 100. The sites run at different hours (Lorcana 06 UTC,
Gundam 18 UTC) so each eBay day (it resets at midnight Pacific) holds one run of
each.

Eligible: TCGplayer reference price ≥ $20. Refresh interval by value ($100+
daily, $50–100 every 2 days, $20–50 every 4), shortened by demand (affiliate
clicks in 30 days: 3+ → 2 days, 10+ → daily) and halved for chase rarities,
booster boxes/cases and sets released in the last 45 days or upcoming. Due
products are ranked by log(price) × (1 + log2(1 + clicks)) × boosts × how
overdue, and the budget is spent from the top: 75% on eBay US, 12.5% each on
eBay UK and AU for the top of the ranking. An eBay result is shown for up to
five days. The homepage "eBay Picks" banner reuses these results (no extra
calls).

## Store matching: number and name, or nothing — 2026-10-25

Rift Compare's lesson: a wrong match puts a common's price and a buy button on
a chase card's page. Cards match on number + ≥60% of the name, variant markers
must agree (Enchanted, LR+, a generic "parallel" ↔ the product's "+" rarity);
titles without a number match only by exact name inside a set the product type
or tags name; ties are no match; non-English product never matches; a price
under ¼ or over 4× TCGplayer's is dropped. On the first runs (2026-10-24) the
price-outlier audit flagged ~4% of priced Gundam offers, and the samples
checked were genuine market spread rather than wrong cards.

## Admin is hard-coded — 2026-10-25

**Owner:** "just make bill.jyang101@gmail.com the admin. I just hard code that
in." `SITE.adminEmails`; `ADMIN_EMAILS` (env) can add more, never remove.

## eBay keys are secrets, not source — 2026-10-25

The owner offered to have the eBay keys hard-coded. The App ID is harmless, but
the Cert ID is the app's client secret and this repo's `data/` is published, so
both go into GitHub Actions secrets (`EBAY_CLIENT_ID`, `EBAY_CLIENT_SECRET`)
via the setup prompt instead. On 2026-10-25 the pair returned
`invalid_client` from eBay's token endpoint: a new production keyset stays
disabled until the Marketplace Account Deletion notification is configured or
an exemption is filed (docs/SETUP.md, step 4).

## Store coverage: every Rift Compare store, plus the sister sites' — 2026-10-25

**Owner:** "we want to have as many sources as possible … Take a look at how
many stores RiftCompare has. If we can get like 80% of that, or more … aim for
at least 200 stores."

Rift Compare tracks 221 Shopify stores. Every one, plus the 321 other stores in
OP Compare's and MTG Compare's lists and an agent search of US/UK stores, was
probed: `/collections.json` for a Lorcana / Gundam Card Game collection (no
Gunpla, Gundam Assemble or Japanese-only collections), then that collection's
`products.json` checked for real product. Collections that came back empty, and
duplicate hostnames of one shop, were dropped after the first full import.
Result: Lorcana 318 stores, Gundam 189 (80% of Rift is 177). On the 2026-10-25
run Lorcana had 379,097 prices; a $20+ card is listed at a median of 56 stores
(6 in stock), and Gundam at 27 (5 in stock). Expensive singles sell out, so
tiles show both "N stores · M in stock", and out-of-stock rows stay in the price
table (dimmed) with their last price.

Stores are fetched 8 at a time (each still one page at a time) so ~300 stores
fit the workflow's timeout. Prices are stored as compact tuples, one file per
set (`data/public/prices/`), plus `summary.json` for list pages: the single
`prices.json` had reached 95 MB.

Currency is now proved per store: four Canadian stores had been labelled US by
the probe (their CAD prices would have shown as US$) and one New Zealand store
as Australian. They were corrected or removed, and the daily import now reads
each store's `/cart.js` currency first and refuses a store whose currency is not
its market's, the ops monitor reporting it.

The same day the cause of a worse bug was found: without `?country=` Shopify
Markets answers in the visitor's currency, and the runners are in the US, so
every non-US store's prices had come back converted to USD (Gameology's A$179.95
box as 135.00) and been labelled local. Every store request now sends the
store's own country (`countryOf`, eurozone → ES as on Rift Compare).

Not yet covered: big non-Shopify US stores (CoolStuffInc, Star City Games,
Troll and Toad, GameNerdz). Each needs its own scraper, and several sit behind
Cloudflare challenges.

## Domains are .com; eBay account deletion is a real endpoint — 2026-10-25

**Owner:** "Lorcanacompare.com and Gundam compare.com are both domains that I
just now bought in Vercel." `SITE.domain` and every link moved from the
planned `.app` names. The sister-site links point at the .com domains; Rift
Compare's own footer was not touched (owner: don't edit Rift Compare).

eBay disables a production keyset until the app handles Marketplace Account
Deletion notifications. Rather than file the exemption, both sites serve
`/api/ebay/account-deletion`: GET answers eBay's challenge with
sha256(challenge_code + EBAY_VERIFICATION_TOKEN + endpoint URL), POST
acknowledges a notice with 200. No eBay user data is stored, so there is
nothing to delete. The shared app registers the Lorcana site's endpoint only.

## Buy clicks are Vercel Analytics events too — 2026-10-25

**Owner:** "enable Vercel web analytics and also … by-click events … the
retailer that it's coming from for each website."

Every buy link already goes through `/go` (which tags the affiliate URL and
writes a `ClickEvent` row for /admin). `BuyClickTracker` (in the root layout)
listens for clicks and middle-clicks on any `/go?` link and sends the Vercel
event `buy_click` with retailer (display name), retailer_key, market,
product, page and destination host. One listener means a new buy button
anywhere is tracked without extra code. Custom events need Vercel Pro; the
`ClickEvent` log works on any plan. Amazon links use Rift Compare's tag
`riftcompare-20` until each site has its own `AMAZON_ASSOCIATE_TAG`.
`tests/affiliate.test.ts` pins the EPN, Impact and Amazon tagging.

## Neon only where it is essential — 2026-10-25

**Owner:** "most of the data, like any sort of public data, is now stored [in
files] … we really aren't using Neon at all for a lot of things, it's only for
… private data that it must have. Make sure there's not much dependency on Neon."

This site was built that way from the start (public data is only files), and
two remaining touchpoints were tightened:

* `/api/me` (called on every page view by a signed-in visitor) reads a signed
  snapshot of the account (email, tier, admin) from the session cookie, and
  goes to Neon at most once a day per visitor to refresh it. Signed-out
  visitors never cause a query.
* `/go` gives its click-log insert 800 ms at most. A slow or missing database
  costs a log row, never a buy click (Vercel's `buy_click` event still records it).

Neon is used for exactly: accounts and sessions refresh, price alerts and
their daily email run, the affiliate click log (admin dashboard and the eBay
demand signal), contact/newsletter rows and Stripe webhook idempotency. Built
and served with `DATABASE_URL` unset on 2026-10-25, every public page, search,
the sitemap and the affiliate redirect still worked. `tests/no-db-on-public-pages.test.ts`
fails if a public page or component imports the database or session reader.

## Paid plans "coming soon"; the first 50 accounts get Premium free — 2026-10-25

**Owner:** "for the premium features, we'll just say coming soon. And we'll
just give the first 50 accounts that register premium … I can't be bothered to
set up Stripe right now."

Sign-up gives the first 50 non-admin accounts per site `foundingMember`,
`tier: premium` and `premiumUntil: 2100-01-01` (Premium for good). /premium
shows the founding offer with places left (`/api/founding`, one count query
cached five minutes at the edge) and "Coming soon" on Plus and Premium. The
checkout API refuses until `PAYMENTS_ENABLED=1` and a Stripe key are set; the
Stripe code is complete and documented in docs/SETUP.md ("Turning payments
on"). Tested 2026-10-25 against a local Postgres: accounts 1–50 founding
Premium, 51–52 free, the counter at 0, checkout answering "coming soon".

## Google is the only sign-in method — 2026-10-25

**Owner:** "I want Google OAuth … just like how we did it for Rift Compare …
That's the only sign-in method."

`/api/auth/google` → Google (authorization-code flow, random `state` in a
10-minute httpOnly cookie, scopes openid/email/profile) →
`/api/auth/google/callback`, which checks the state, requires a verified
email, finds the account by Google id or email (or creates it; the first 50
non-admin accounts become founding members, as before) and signs in with the
same session cookie. Email/password sign-up and login were removed with
bcrypt; `passwordHash` stays as an unused nullable column so the schema
change is additive. `next` only accepts same-site paths. Setup:
docs/GOOGLE-OAUTH-PROMPT.md (one Google Cloud project, one web client per
site, `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` in each Vercel project).

## Price comparison only: accounts, Premium, alerts, email and the database removed — 2026-10-25

**Owner:** "I don't care about the sign-in feature anymore … get rid of the
sign-in features. We don't need the user accounts at all. Get rid of the
premium … just have it in an archive … get rid of anything that we need to send
as an email to users. We don't need Resend … it's just a website that helps you
compare the price of cards, monetized through affiliates and in the future,
potentially ads … make it more minimalistic."

Removed from the build and moved to `archive/accounts-premium/` (README there
explains how to restore): Google sign-in and sessions, the Prisma/Neon
database, Free/Plus/Premium and Stripe, founding members, price alerts and
their email run, Resend and owner notifications, the contact form, the
newsletter and /admin. The full price history is now public on every card
page. Contact is a mailto link to the public address. Clicks are recorded only
by the Vercel `buy_click` event, so the eBay prioritiser ranks by value,
rarity, sealed type and set age (its demand input is an empty map). The ops
monitor fails its workflow run instead of sending email: GitHub notifies the
owner. This supersedes the account, Premium, founding-member, Google sign-in
and Neon entries above. The eBay Marketplace Account Deletion endpoint stays
(eBay requires it, and it stores nothing).

## Rift Compare's Premium tools are free here; new logo and link thumbnail — 2026-10-25

**Owner:** "a lot of the features that we have on Rift Compare, like Deal
Finder, Rising Cards, Demand Finder … let's just make it all free … any users
can use it for free."

`/tools` hosts them, free and account-less, all computed from the daily
summary (`src/lib/tools.ts`):

* **Deal Finder:** every in-stock store or eBay offer 8–60% under TCGplayer
  market, in every market (converted to USD for the comparison), capped at the
  1,200 biggest savings. Filters are client-side. `/deals` 308s here.
* **Rising Cards:** up more than 2% in 7 days and not down over 30, weighted
  by the size of the rise, the 30-day trend and how few stores still have stock.
* **Demand Finder:** cards listed at 10+ stores, ranked by the share sold out.
* **Best Basket:** paste a list and get the cheapest in-stock price per card
  in your market (US TCGplayer/eBay as fallback), plus the stores that can
  fill most of it. A plain name matches the base printing; add the number for
  a variant. Postage is not included (Rift Compare's measured postage was not
  ported).
* **Trade Calculator** and **Selling Fee Calculator** (TCGplayer 10.75% +
  2.5% + $0.30; eBay 13.25% + $0.40, labelled as estimates).

Not ported: Box EV (no reliable pull rates yet, and a wrong EV misleads
buyers) and the pull tracker (it needs accounts).

**Logo:** original marks, not trademarks. Lorcana is a faceted hexagonal ink
crystal with an ink drop and sparkles. Gundam is a mecha head with V-fin, eyes
and red chin. `src/content/logo.tsx` is the source; `icon.svg`, `apple-icon.png`
and the header use it. **Link thumbnail** (`opengraph-image.jpg` /
`twitter-image.jpg`, 2400×1260) is built like Rift Compare's: headline, logo
and bullets on the left, real screenshots of a card page's price table and a
set page in browser frames on the right. Blog posts set it explicitly, because
their own `openGraph` would otherwise drop it.

**eBay matching tightened** after the first production runs put a Japanese
"Set of 3" and PSA/TAG-graded slabs on English raw cards: graded and
non-English listings are rejected, the price floor rose from 40% to 50% of
market, and each import re-checks saved results against the current rules,
so a tightened rule purges old matches without spending calls.

## eBay is highlighted, and its coverage was raised before launch — 2026-10-25

**Owner:** "make sure that eBay prices are highlighted, and all the eBay
prices are on the websites … the API keys are working before we make these
posts."

Every card page now opens its price comparison with an eBay call-out: the
cheapest Buy It Now in the visitor's market (eBay US as the fallback), with
shipping where eBay gives it, an eBay-blue "Buy on eBay" button and an "All
eBay listings" search link. Both go through /go, so the affiliate tags and the
`buy_click` event apply. eBay rows in the table carry the eBay wordmark, a
tint and the same button.

The keys were confirmed working (a token was issued and the live remaining
count read) and the first production runs were audited. Three matcher gaps
were fixed:

* Promos numbered "14" on TCGplayer but "14/P3", "14/D23" or "6/CC1" by sellers
  now match on the numerator.
* Sealed queries no longer contain an apostrophe ("Illumineer's" found nothing).
* Bracketed qualifiers ("Store Tournament Winner Pack 01", "SDCC 2026") must
  be at least half present in the title, so a participation card or a magazine
  promo never takes a winner card's price. Numbers in brackets don't count,
  and NTC / WCS are expanded.

`scripts/ebay-recheck-misses.ts` re-queried only the products without a match,
inside each site's daily share: about 1,060 calls in total.

Result on 2026-10-25, cards worth $20+ with a live eBay price: Lorcana 407 of
493 (82%), Gundam 274 of 362 (75%), across eBay US, UK and AU. The rest had no
matching English, ungraded, single-copy Buy It Now listing. Most are event
promos and serialized cards.

## eBay: cards from $10, every sealed product — 2026-10-25

**Owner:** "all the sealed products also must have … the eBay quota … change
it to cards that are $10 or more … all the sealed products should have it as
well."

`SITE.ebay.minPriceUsd` 20 → 10, and it now applies to cards only: every
sealed product is eligible whatever its price. Pre-orders with no TCGplayer
price rank as a $50 product and are searched with no price window. Sealed
refreshes at least every 48 hours. The planner still spends from the top of a
value × demand × staleness ranking inside each site's 2,500.

Sealed matching was the weak side (cases matched 0 of 29). Three fixes:

* Sealed searches use eBay's whole Collectible Card Games category (2536).
  Cases, decks and gift sets are listed outside "Sealed Booster Boxes" (183456).
* "Boxes", "packs" and "decks" in a title count as the singular.
* Pack fillers TCGplayer lists as sealed products (inserts, lore cards,
  tokens) are typed "Insert". They never get an eBay call and don't appear on
  /sealed.
* A "Bonus Pack" product never takes a listing that says "deck only" or "no
  bonus pack".

Result on 2026-10-25 after re-checking every eligible product without an eBay
price on eBay US. Lorcana: cards $10+ 406 of 411, sealed 145 of 217 (booster
boxes 14/16, Troves 14/15, collections 17/18, starter decks 38/47, cases
24/59). Gundam: cards $10+ 396 of 458, sealed 77 of 134 (booster boxes 7/7,
booster packs 25/26, cases 7/29). Cases are the weak spot: there are few
English Buy It Now case listings.

## 2026-10-25 — SEO hygiene: www is canonical, hub pages, breadcrumbs

- **Canonical host is `www.`** (`SITE_URL` in `src/lib/site.ts`). Canonicals,
  og:url, the sitemap and robots.txt all use it. The apex → www 301 is a Vercel
  domain setting (Domains: www primary, apex "Redirect to www", 301), not code:
  a code redirect would loop while Vercel still sends www to the apex. If
  `NEXT_PUBLIC_SITE_URL` is set in Vercel it overrides this; keep it unset or www.
- **og:url follows the canonical.** The layout used to set og:url to the site
  root, so every page shared the homepage's. `canon(path)` sets both.
- **Hub pages:** `/cards/rarity/<rarity>` and `/sealed/<type>` (`src/lib/hubs.ts`),
  only for rarities/types that have products, so the sitemap never lists an
  empty hub. "+" becomes "-plus" in slugs (LR+ and LR++ must not collide).
- **Breadcrumbs** (`components/Breadcrumbs.tsx`, with BreadcrumbList schema) on
  card, set, hub and guide pages; set pages link to neighbouring sets.
- The sitemap was already clean (only 200, self-canonical, no parameters);
  checked with curl over every non-card URL and a sample of card pages.

## YGO Compare: the Gundam/Lorcana engine, sized for Yu-Gi-Oh! — 2026-10-26

**Owner:** "create a website for comparing Yu-Gi-Oh cards … leverage how we
did it for Gundam and Lorcana … they don't really have a database … you
don't really need accounts … blog posts as well … split the eBay API keys …
1,500 each … we don't want it to cost a lot to run Vercel."

**Engine, not a fork.** Copied from Gundam Compare (identical to Lorcana
Compare); every Yu-Gi-Oh!-specific need became a `site.config.ts` option the
other two leave off, and the engine changes were ported back to both repos.
The half-built `apps/ygocompare` in `Specifxx/CompareEmpire` was a DexCompare
copy with generated prices; only its candidate store list was reused.

**What Yu-Gi-Oh! needed:**

* **Numbers** (`numberStyle: "ygo"`): `LOB-EN005`, `RA01-EN008`,
  `YGLD-ENA01`, old `LOB-001` and European `LOB-E001`. The language is part
  of the key, so `-DE`, `-FR`, `-AE` (Asian English) and the rest never match.
* **Rarity must agree** (`rarityMustAgree`): Rarity Collections and
  Quarter Century reprints give one number up to six rarities. A store or
  eBay title that names a rarity, in full or by an alias (QCSR, PlScR, UR),
  must name the product's own, after the card's own name is removed ("Rare
  Metal Dragon"). A title naming none, between several rarities, is a tie and
  no match, as before.
* **Editions**: 1st Edition / Unlimited / Limited are TCGplayer printings. A
  store's edition comes from its title or variant; unstated with several
  printings stays unknown. Shopify variants that mix editions become one offer
  per edition.
* **Slugs** (`slugStyle: "name-number"`): "Dark Magician" has dozens of
  printings, so every card slug carries its number, and clashes take the
  rarity, settled from the whole TCGplayer listing so a slug never moves.
* **A US$1 catalogue floor** (`catalogMinCardCents: 100`): TCGplayer lists
  tens of thousands of Yu-Gi-Oh! printings, most worth cents. Every server
  function bundles `data/`, so cards under $1 in every printing stay out,
  except in sets from the last 120 days. Sealed always stays.
* **Sealed types** (`sealedTypes`): tins, structure decks, special editions,
  and accessories (sleeves, mats, deck boxes) marked as not-sealed so they
  never get an eBay call.

**Stores.** `scripts/probe-stores.ts` (run in GitHub Actions; the stores
can't be reached from Claude's sandbox) checked 534 candidate stores: 207 sell
English Yu-Gi-Oh! through Shopify. BinderPOS stores list their whole ~46,000
card catalogue, mostly out of stock, so their in-stock collection is used
where one exists. Used, damaged and graded listings are now left out
everywhere.

**eBay**: 1,500 calls a day at 12:17 UTC, cards from $20 (Yu-Gi-Oh! has
thousands of $10 cards), every sealed product. Gundam and Lorcana dropped
from 2,500 to 1,500 the same day.

**TCGCSV** began answering HTTP 401 to browser-like User-Agents (first seen
from this site's first run): the engine now names the app
(`YGOCompare/1.0 (+https://www.ygocompare.com)`); ported to the other two.

**IndexNow** now sends the hubs, the newest sets, the guides and every product
from a set released in the last 45 days (at most 1,000 URLs), at the www
address the canonicals use, instead of nine hub URLs at the bare domain.

## 2026-10-26 — The address is ygocompare.app, bare domain, no www

The owner bought ygocompare.app (not .com). `SITE.apexHost: true` makes the
bare domain canonical (`SITE_HOST` in `src/lib/site.ts`): canonicals, the
sitemap, robots, IndexNow, the ops monitor and the TCGCSV User-Agent all use
`https://ygocompare.app`. This reverses the "www is canonical" entry above for
this site only; the other engine sites keep www (the option defaults off).
There is no app-level www redirect, and the setup prompt adds only the bare
domain in Vercel, ADDS DNS records and never edits or deletes one, and sets
no redirect: today's outage on the other sites came from redirect and DNS
changes made before Vercel showed the records as valid.

## 2026-10-26 — Correction: the domain is ygocompare.com

The owner owns ygocompare.com, not .app (the entry above named the wrong one).
`SITE.domain` is `ygocompare.com`; everything else in that entry stands: the
bare domain is canonical (`apexHost: true`), no www, no redirects, and setup
only adds DNS records. The first Vercel project was deleted; the setup prompt
creates a new one.

## One engine, three repos — 2026-10-27

**Owner** chose, on the "which direction for the other sites" card, "Shared
engine + polish, no Pro": the three no-database sites keep one engine, get
RiftCompare's look, and get no accounts or Pro until a site passes about 50
Google clicks a day and RiftCompare Pro has 10 paying members.

The engine was already copied by hand into three repos, and had drifted by
three files in a day (the family footer, the ops monitor's not-yet-live
warning, YGO's store probe). Merging the repos into one was rejected: each
Vercel project, its secrets, its daily data commit and its `[deploy]` gate
point at its own repo, and moving them is owner work in three dashboards for
no visitor-facing gain. Instead `engine.json` names the engine's files,
`scripts/engine-sync.sh` copies them (keeping each repo's `package.json`
name), and `scripts/engine-drift.ts` compares git blob ids with the sisters'
`main` through the GitHub API (one tree call per engine directory, never the
whole repo: `data/` is too big for a recursive listing). On a pull request it
only reports, because the first of three PRs is always ahead of the other two;
the Tuesday run fails, so GitHub emails the owner, when drift has outlived a
release. `scripts/probe-stores.ts` is YGO research, not engine.

## RiftCompare's buy path on the card page — 2026-10-27

Second step of the owner's "Shared engine + polish, no Pro". The engine
already used RiftCompare's colours and buttons; what it lacked was
RiftCompare's buy path. At 390px wide, the card image filled the first screen
and the price table started about 1,000px down, below the image and the
attributes.

- Phones get the name, price and a "Cheapest in <market>" block with its Buy
  button first, with a small thumbnail beside the name. The big image and the
  details come after the prices. Once that block and the table have scrolled
  away, a sticky "$X at store · Buy" bar shows (RiftCompare's
  `CardMobileBuy.tsx`). Both links go through `/go` with `from=card_top` /
  `card_bar`, so `buy_click` counts them separately from table clicks.
- `lib/price-rows.ts` is the one row order (in stock, cheapest item price
  first; then the US references; then out of stock). The table, the top block
  and the bar all read it, so they can't name different "cheapest" rows.
  Before this, a store's out-of-stock row could sit above a cheaper in-stock
  one. Out-of-stock rows now fold behind "Show N out-of-stock listings".
- "Prices checked N hours ago" sits beside the table. It's relative in the
  browser, because the page is cached for six hours. The in-stock count in the
  header now says "worldwide", because it counts every market.
- The phone header fits at 390px (market picker shows the code only, theme
  toggle shows the icon only), and phones get the search box.
- `scripts/engine-sync.sh` now copies new, not-yet-committed engine files too.
- Not ported: accounts, watch buttons, Pro (owner's choice) and store codes
  (`STORE_PARTNER_DEALS` is still empty on RiftCompare; port it when a store
  signs).

## The phone Cheapest block names eBay or TCGplayer — 2026-10-27

Owner: more eBay and TCGplayer clicks, visible on a phone and clicked because
they are worth it. Below md `CardTopBuy` showed one row, and when a store is
cheapest its link earns nothing. `priceRows` now returns `paidAlternative`: the
market's cheapest in-stock eBay or TCGplayer offer when a store is cheapest and
it is within 20%, with how much more it costs. The block names it on a second
muted line ("or $13.78 on TCGplayer (+3%) →", Paid link tag) through `/go` with
`from=card_top_alt`, so its clicks count separately from `card_top`. A real row
at its real price: never called cheaper, never reordered, the Buy button stays
on the cheapest. Outside the US the converted US references never qualify.
Same change on RiftCompare and OP Compare that day (engine change, all three repos).

## Cards TCGplayer has no photo of — 2026-10-27

Every tile in YGO Compare's "newest set" was a broken image. TCGCSV fills in
`imageUrl` for every product, but when `imageCount` is 0 TCGplayer's CDN
answers 403: a whole reprint set (Legendary Dragon Decks, 2020 Date Reprint)
and about one Yu-Gi-Oh! product in twelve. The import now stores no image for
those, and a card without one takes the photo of another printing with the
same number and name (same rarity first), never a looser match: a missing
photo is better than the wrong card. A tile with no image says "No image yet".
Engine change, all three repos.

## Old sets TCGplayer re-dated to today — 2026-10-27

TCGplayer moved 18 old Yu-Gi-Oh! groups' `publishedOn` to 2026-10-25 (2004
promos up to a 2025 reprint), so a 2020 Date Reprint became the home page's
"newest set" and every card in those sets skipped the catalogue floor.
Product ids only grow, so the import (`fixRedatedSets`) dates a set by its
lowest product id: a date in the last 60 days more than a year after the
median date of the five sets with the nearest ids takes that median. Older
dates are never touched (promo groups gain products for years). On the
2026-10-26 catalogues it moves 7 YGO sets and nothing in Gundam or Lorcana.
Engine change, all three repos.
## 2026-10-27 — 515 stores: every sister site's stores probed

Owner: "we need like way more stores … it's a bigger game, so we can get even
more stores." Every store host in the sister repos (Rift, OP, MTG, Gundam,
Lorcana, CompareEmpire) that the first probe had not seen, 2,350 of them
(`research/candidate-hosts-2.txt`), went through the same probe: 312 sell
English Yu-Gi-Oh! through Shopify. Four were left out by hand (graded and
Japanese only, accessories only, Japanese only, event tickets), and 308 were
added: 515 stores (US 209, CA 123, AU 68, UK 66, EU 48, SG 1).
2026-10-26 catalogues it moves 7 YGO sets and nothing in Gundam or Lorcana.
Engine change, all three repos.

## eBay and TCGplayer lead every price table — 2026-10-27

Owner: eBay and TCGplayer at the very top of every price list, even when they
are not the cheapest. `priceRows` returns `display` and `pinned`: the market's
cheapest eBay offer, then its cheapest TCGplayer offer (a local row, else the
US reference, "≈" converted), then the other live rows, then out of stock.
`PriceTable` draws that order with a "Shown first" tag on the two pinned rows
and "+N% vs cheapest" when one is dearer; "Cheapest" stays on `cheapest`, which
the phone buy block, sticky bar and metadata still read. Their clicks go
through `/go` with `from=<page>_pinned`. `/about` says so. Engine change, all
three repos; same change on RiftCompare and OP Compare that day.


## 2026-10-27 — every site links the whole family

The owner, once YGO Compare existed: "our website should all have all of our
compare websites now in the suite of websites … just try to backlink all of
it." Every site's footer now links the other eight: RiftCompare, OP Compare,
DexCompare, MTG Compare, Gundam Compare, Lorcana Compare, YGO Compare
(ygocompare.com), CamCompare (www.camcompare.app) and Compare Empire
(www.compareempire.com, Australian tech prices), each on the host it already
uses (no apex or www change). Plain followed links, never sponsored: they are
our own sites. The link text says what each compares ("Yu-Gi-Oh! card prices",
"Camera and lens prices"), with the site's name after it, rather than the
brand alone. MTG Compare is sealed-only since 2026-10-21, so its anchor now
says "Magic: The Gathering sealed prices" everywhere.

Footer only. In-page blocks ("Compare other TCGs" on card and product pages,
the article blocks) keep to card games, and the two sites that are not card
games are labelled as the wider family, so nine look-alike sites linked from
every page body never read as a link network.

Engine change, all three repos: `SisterSite.anchor` (optional) is the link
text in the footer and the blog's "Also from us" line, the name after it;
`tests/sister-sites.test.ts` pins eight others, once each, never this site.
Each site's list is in its own `site.config.ts`.

## Vercel cost: no prefetch, a day per page, fewer bots — 2026-10-27

**Owner:** "we gotta make sure ygocompare is also optimised to cost less on
vercel." YGO Compare has ~16,700 card URLs, three times Gundam's, so every
per-URL cost is three times larger here. Already lean before this: no
database, no middleware, image optimisation off, nothing prerendered at
build, one build a day. What was still spending:

* **Link prefetch.** In production every visible `<Link>` to an ISR page
  fetches its whole RSC payload, and a card nobody has opened since the
  release renders and writes to the ISR cache on that prefetch alone. A set
  page shows hundreds of tiles; scrolling one cost up to hundreds of renders
  and writes. `src/components/Link.tsx` wraps `next/link` with
  `prefetch = false` (as MTG Compare and Rift Compare do), and every file uses
  it. A click still navigates client-side.
* **ISR timers that could never show new data.** `data/` ships inside the
  deployment and each daily release starts with an empty ISR cache, so a card
  re-rendered six hours after the release showed exactly the same prices and
  wrote them again: up to four renders and writes per crawled URL a day for
  nothing. Card, set, rarity and sealed-type pages and the list hubs now
  revalidate every 86400 s. Freshness is unchanged: the release, not the
  timer, brings new prices. The home page ("Prices updated N hours ago") and
  preorders (filters by today's date) stay at 21600. Nothing goes under 21600
  (`tests/vercel-cost.test.ts`).
* **Crawlers.** robots.txt now blocks Rift Compare's list of bulk scrapers
  (Bytespider, MJ12bot, DotBot, PetalBot…) that render the long tail and send
  nobody, and `Disallow: /*?` (no sitemap URL carries a query; Allows keep
  `/_next/`, share images and icons). Google, Bing, the AI answer engines,
  AhrefsBot and SemrushBot are untouched; the test pins it.
* **Search CPU.** `/api/search` tokenised all ~17,000 product names on every
  keystroke (~40 ms of CPU); the tokens are now built once per instance
  (~5–10 ms a query). The box waits 250 ms instead of 150 and sends the query
  lower-cased so different casings share one CDN entry.

**Not done.** CDN-cached `force-dynamic` card pages (OP Compare's move):
with one render per card per release left, ISR is close to break-even, and
the CDN cache is per region. Revisit if Vercel's ISR writes line still leads
the bill. Skew Protection (a project setting, ~15% of each write) is the
owner's call.

Engine change, all three repos.

## The cheaper marketplace leads the pinned pair — 2026-10-27

The pin above put eBay over TCGplayer whatever their prices. In the US
TCGplayer is the cheaper of the two on most products, and it pays about 2.5
times more per click than eBay (30 days to 2026-10-26, across the family), so a
dearer eBay row sat on top of it. `pinnedOrder` (`src/lib/price-rows.ts`) now
puts the cheaper of the two first, TCGplayer on a tie, when both are this
market's own rows; a local TCGplayer row goes above a US eBay reference;
otherwise eBay leads as before. Measure `/go?from=card_pinned` by retailer a
week after release against the week before. Same change on all five card sites.

## Rift Compare's search playbook, ported — 2026-10-27

**Owner:** take Rift Compare's SEO and apply every best practice to the other sites.

Rift Compare's search clicks come from pages whose titles say what people type:
"<set> card list" (its set pages lead with "Card List: All N Cards + Prices"),
card titles that fit Google's ~60 characters with the price word kept, and a
homepage that leads with "<game> Card Prices". This engine now does the same:

* **Titles fit 60 characters** (`src/lib/seo-title.ts`): every page offers a
  ladder of candidates, most specific first, each tried with " | <site>" and
  then bare. Card pages: "<card> <number> Price — <game> <set>", stepping down;
  a number already in the store's name is said once. Set pages:
  "<game> <set> Card List: All N Cards + Prices"; `/sets` owns "<game> sets in
  order"; `/cards` owns "<game> card list"; the homepage "<game> Card Prices —
  Compare N Stores".
* **Structured data:** `ItemList` on set pages and `/sets`, `Organization` on
  the homepage (the WebSite names it as publisher), an image and logo on every
  Article.
* **Internal links:** a set page lists the guides that name it (`postsAbout`,
  whole-word, three characters or more); every guide ends with "More guides" and
  "Free price tools".
* **`/llms.txt`** maps the site for AI answer engines (Rift Compare has had one
  since September), built from the same data as the pages.

Not ported: Rift Compare's author pages and Person bylines (its byline is the
owner's statement about that site only), and its news sitemap (no news posts here).

## One family page and "Searching another game?" instead of a hub domain — 2026-10-28

The owner asked whether a separate hub site (tcgcompare.app or "TCG Empire")
should proxy all the compare sites to win generic queries like "compare TCG
card prices". Not built. A proxy that shows the same card pages would copy
the sister sites and split their rankings (the split-query problem fixed on
RiftCompare the day before). A link-only hub on a new domain has no authority
and no card pages to rank with. TCGPriceEmpire, a full multi-game site, was
built once and never launched (archived in CompareEmpire on 2026-10-27).
Buying the domain is the owner's call and is on hold.

What shipped instead, at no cost:

- **"Searching another game?"** Under a search on each of the seven
  card-game sites, a line links the same words to every other card-game site's
  own search (its SearchAction target). Someone typing "Charizard" on
  RiftCompare is pointed to DexCompare instead of a dead end. These are search
  links, so they're `nofollow`: a results page is noindex everywhere. Nothing
  is fetched from the other sites.
- **One `/tcg-price-comparison` page, on RiftCompare only.** It lists every
  game we compare, has a search box that sends the words to that game's site,
  and is linked from RiftCompare's "Compare other TCGs" footer heading. One page
  on the strongest domain, never a copy per site, so the family never competes
  with itself for the generic query.
## Partner tags by site, eBay calls to YGO, and two price-row bugs — 2026-10-28

**Owner:** "we haven't generated any sales from those tags yet"; every affiliate
link must say which site it came from.

* **Tags.** `/go` tags `<site>-<market>-<placement>-<product>` in EPN's
  `customid`, Impact's `sharedid` and `subId1` (Rift Compare's earnings digest
  reads SharedId first; with only subId1 these sites' TCGplayer sales read as
  "No tag"), and Amazon's `ascsubtag`. Store links get
  `utm_source=<domain>&utm_medium=referral` so a store sees what we send it.
* **eBay budget.** Gundam and Lorcana spent ~1,000 of 1,500 a day covering every
  eligible product; YGO's 3,407 hit the cap. Lorcana 1,150, Gundam 1,150, YGO
  2,200: still 4,500 of 5,000.
* **TCGplayer's "low" is not trusted below half the market price** (US$3+
  products; `src/lib/import/sanity.ts`). Lorcana's Hyperia City booster box
  showed TCGplayer at US$1.00, market US$150.67, as the cheapest price.
* **No eBay row without a reference.** TCGplayer's price, or for a product it
  doesn't price yet the cheapest in-stock store price; outside 0.25x-4x of it the
  row is hidden (the store rule). Stardust Trails booster packs showed booster
  boxes at US$83-129.
* **Pack inserts out of the index.** Lorcana's 157 puzzle inserts and ink drops
  (a few cents each) were 12% of its sitemap; now out of it and noindex.

## Sitemap lists cards from $5 — 2026-10-28

Search Console's URL Inspection sample on 2026-10-28: 28 of 31 URLs from the
16,191-URL sitemap were unknown to Google, two weeks after launch. A new domain
gets a small crawl budget, and it was spread over thousands of $1 cards nobody
searches for. `SITE.sitemapMinCardCents` (engine option, default 50) is 500
here: about 8,000 URLs, every sealed product, set and guide included. Cheaper
cards are still linked from their set pages. Revisit once most of the sitemap
is indexed.

## eBay pushed harder on the card page's phone buy block — 2026-10-28

The owner asked for more eBay clicks across DexCompare, MTG Compare and the
engine sites: most buy clicks go to stores that pay nothing. On the engine's
phone buy block, the "or $X on eBay/TCGplayer (+N%)" line now shows a paid row
up to 50% dearer than the cheapest store (was 20%), and when there is none, an
"or check listings on eBay →" search (`from=card_top_ebay_search`). Both are
real rows or a plain search, labelled "Paid link"; nothing is reordered and no
price is estimated: the owner floated showing an estimated eBay price that
"happens to be cheapest", which was not built because it would mislead buyers
(Australian Consumer Law, eBay Partner Network rules).

## Card ad strips: real cards on eBay and TCGplayer, on every page — 2026-10-28

**Owner:** "we need more ads everywhere … more TCGplayer ads and more eBay ads",
like the eBay banner of real cards that earns on Rift Compare, and noted that
TCGplayer is back in Australia.

* **What.** Two ad strips (`src/components/CardAds.tsx`, tiles chosen in
  `src/lib/card-ads.ts`): a row of real cards with their photos and the cheapest
  live eBay Buy It Now in the visitor's market (eBay US where that market has
  fewer than four), and a row with TCGplayer's market price linking to the
  product on TCGplayer. Each strip is labelled "Ad", ends in a "Shop eBay" /
  "Shop TCGplayer" tile, and carries its own disclosure line. Clicks go through
  `/go` with `from=<page>-ebay-strip` / `<page>-tcg-strip` (and `-all` for the
  shop links), so they show in the tag reports by placement.
* **Where.** Homepage (replaces eBay Picks, which was US-only), set pages (eBay
  after the top cards, TCGplayer after sealed), card pages (eBay below the price
  history, TCGplayer after "More from"), and every other page above the footer
  (`FooterCardAds`), except the policy pages. Never above or between price rows,
  never a pop-up.
* **No extra eBay calls, no hosted creatives.** The listings are the import's
  own results: `summary.json` gains `e`, the cheapest in-stock (not pre-order)
  eBay listing per market. `scripts/rebuild-summary.ts` wrote it from the
  committed shards so the strips work before the next import. Impact's hosted
  TCGplayer banners are seasonal and expire; ours are always today's cards.
* **Ads, not price claims.** A strip's tile never feeds a "cheapest" line, a
  sort, structured data or the sitemap.
* **TCGplayer Direct in Australia.** Since 2026-10-07 TCGplayer Direct ships
  Magic, Pokémon and Yu-Gi-Oh! singles to Australia. `tcgplayerDirectMarkets`
  (site config, off by default) lets the strip say so: YGO Compare sets `AU`;
  Gundam and Lorcana say "US marketplace · prices in US$" outside the US.

## Store audit: 47 stores added, 76 that matched nothing out — 2026-10-28

**Owner:** check every site's store health and make sure the latest stores
are on it.

* **Health.** Every store the last import read with two or fewer matches, or
  none in stock, was re-probed from a GitHub runner in its market with the real
  matcher on page one of each Yu-Gi-Oh! collection. The 76 that still matched
  nothing are removed. gsgameon, burbankcards, playntradewpg read again from new collections. Obsession Gaming and Kuma Cards started
  blocking on 2026-10-27 on every sister site and stay for now.
  Most of the YGO removals were stores added on 2026-10-27 from the sister
  sites' lists that turned out to carry no Yu-Gi-Oh! printing the catalogue
  holds (`catalogMinCardCents` keeps sub-dollar cards out), so they never
  matched a product.
* **New stores (515 → 486)** come from every store on the
  eight sister sites' registries and the official Riftbound store registry's
  Shopify game stores, probed the same way: added only when at least five
  products match, three are in stock, the store charges its market's currency,
  and it is not a second address of a store already listed. Fetch TCG stays
  out (a marketplace, not a store).


## Small eBay + TCGplayer pair near the top, and the Gunpla pages get ads (2026-10-29)

Owner: on card, sealed and other product pages the eBay and TCGplayer strips should "also show up … near the top, but much smaller so it's not intrusive", and the Gunpla section should carry the ads like every other page. `CompactCardAds` (CardAds.tsx) is one slim box of 56px tiles, an eBay row and a TCGplayer row (side by side from `lg`), each with an "All →" link, one "Ad" + disclosure line, placed under the page's price and Buy block: on `/card/[slug]` (singles and sealed, the same tiles as that page's big strips) and `/kit/[slug]` (the game's top cards). Its `/go` tags carry `-mini` (`card-mini-ebay-strip`, `kit-mini-tcg-strip`…) so the two placements are measured apart. The kit pages and hubs now also get the footer pair (`FooterCardAds` no longer skips `/kits` and `/kit/`). The full-size strips stay where they were.

## Kit pages carry eBay ads of the kits, not card ads (2026-10-29)

The card ads that went onto the Gunpla section earlier today were a poor fit beside a model kit. Kit pages now show the
kit's own box photo, then its grade's popular kits, as eBay tiles: a slim row under the Buy button and a full strip
below the page; `/kits` and each grade page carry the full strip of their popular kits. Each tile is a tagged `/go`
eBay search for that kit's name in the visitor's market (`from=kit-mini-ebay-kit`, `kit-ebay-kit-strip`,
`kits-…`, `kit-grade-…`), so it costs no eBay API call. The card footer pair no longer shows on kit pages
(`FooterCardAds` OWN_STRIPS). Engine code: only a site with `SITE.kits` renders it.

## One pre-order page per release — 2026-10-29

Rift Compare's most visited page is a single release's pre-order page
(/radiance-preorders, 2.2K visitors in 14 days to 29 October); OP Compare's
/eb05-preorders (593) and MTG Compare's Star Trek page (302) repeat it. This
engine had one generic /preorders page whose title changed with the next set,
so it could rank for no release. Each release now has its own page,
`/preorders/<set slug>` (`lib/preorders.ts`, `app/preorders/[slug]`): "<game>
<set> Pre-Order Prices: Booster Box Compared", the set's sealed products with
every store's price, its facts and FAQ (`content/preorders.ts`, keyed by set
slug; a set without copy still gets a page from its data). /preorders is the
hub listing them and names no set, so it never competes with them.

A set has a page while upcoming with any sealed product, and for 45 days after
release if it has a booster box (then "<set> Booster Box Prices"; release week
is when most people shop for a box). After that its URL 308s to the set page,
so no stale page competes with the card list. The soonest release is linked
from a one-line strip under the header on every page, the homepage's
"Pre-orders and new releases" block, the set page and the sitemap. Six hours,
nothing prerendered at build. Family links now point at dexcompare.app and
compareempire.com, the canonical hosts (their www names lost DNS on 2026-10-26).

## 2026-10-29: A "most valuable cards" post for each recent booster set

Owner (29 October): the smaller sites need many more useful posts, and RiftCompare's Google traffic comes from set
and chase-card searches. `src/content/blog/set-chase.ts` adds one post for each of fourteen recent sets, from
Rage of the Abyss to Beyond the Brave, the Battles of Legend sets and Rarity Collection 5 included. Every table and
price is a live token; the counts in the prose were read from the 28 October data and say so, and they count
printings in our catalogue (which leaves out cards under US$1 in older sets), never "cards in the set". No post is
called a "card list" (`/sets/<slug>` owns that query), and no post repeats a rarity list: the set posts link
`/cards/rarity/<slug>`. Magnificent Monsters is left out because its Grand Master Rare prices come from a handful
of listings (one at US$68,000). Content only, no engine change.

## DexCompare's buy layout: market bar, one loud button, buy rows on set pages — 2026-10-29

Fourteen days to 29 October (Vercel): DexCompare turned ~44% of visitors into
a store click, Gundam 12%, Lorcana 25%, YGO 4%. YGO's visitors came from a
Reddit post that linked a set page, which listed sealed only as tiles: no
price in the visitor's currency and no button. Three things ported from Dex:
the price table opens with the market its prices are for, its in-stock store
count and a one-tap market switch (the header picker alone went unnoticed);
only the best price gets the solid "Buy now" button and every other row says
"View deal" (Dex's red-button rule); and a set page opens with its booster
boxes and sealed, each with its cheapest price in the visitor's market and a
"Buy now" through /go (`SealedQuickBuy`, from=set_quickbuy) before the card
list. Measure buy_click per visitor again around 12 November.

## 2026-10-30: One eBay campaign for every Compare site, hard-coded

**Decided (owner).** Every Compare site now sends eBay clicks to ONE EPN campaign, 5339155912 (RiftCompare's,
already set up), hard-coded in the code: no variable overrides it any more, so a forgotten secret or Vercel
value can't split the sites again. The sites are told apart by the `customid` prefix alone, which comes first
in every tag; this site's is `ygo-<market>`. The eBay import's affiliate header uses the same constant, and /go re-tags stored listing URLs, so listings saved under the old campaign earn on the new one at once.
Replaced: 5339155911 (WargameCompare, FigureCompare, Compare Empire, K Young), 5339231473 (Lorcana),
5339231474 (Gundam), 5339234013 (YGO). Old secrets/variables (`EBAY_AFFILIATE_CAMPAIGN`,
`NEXT_PUBLIC_EBAY_CAMPAIGN_ID`, `EBAY_CAMPAIGN_ID`) are no longer read and can be deleted.

## 2026-10-30: three stores out so the ops monitor goes green again

The ops monitor failed every run since 2026-10-27 on three stores, which hid any new problem behind the same daily
email. Removed: Obsession Gaming (AU, Cloudflare challenge, 403) and Kuma Cards (UK, 401), both blocking every sister
site since 2026-10-27 (Gundam and Lorcana Compare already list neither), and Rival Cards (CA), whose Yu-Gi-Oh! boxes
are titled without an edition ("2026 Yu-Gi-Oh! Blazing Dominion Booster Box"), so they never match a `[1st Edition]`
product and the matcher is not loosened to take them. Re-probe Obsession and Kuma on 2026-11-11; add either back only
when its feed answers a runner again.

## 2026-10-30: quick view on every product tile (from K Young); Amazon second

Owner: "I really like the kaeyoung quick view pop ups, can we do that for … all the other sites". A plain click on a
card or sealed tile (`ProductTile`) now opens K Young's quick view at once with what the tile shows (art, name, set),
then draws the card page's own `PriceTable` (same rows, same order, same market picker) from `/api/quick/<slug>`, a
function response the CDN keeps six hours like the pages (`Cache-Control: s-maxage=21600`); it is fetched ahead when
a mouse rests on a tile. The tile is still a real link, so crawlers, new tabs and modified clicks reach the card
page, whose server HTML keeps every price. Amazon's row on sealed tables moves from the top to just under the first
eBay row (owner, 2026-10-30: eBay first, Amazon second), or stays first when there is no eBay row. Engine change,
identical in Gundam, Lorcana and YGO Compare.

## 2026-10-31: wrong-price reports and store suggestions go to a private GitHub repo

**Owner:** "for all of these websites … we must have the ability to report any prices that are wrong, for users to
suggest a store … it's just stored within the GitHub … a daily job that checks for that."

* Every Compare Empire site now has the same two forms: **Report a wrong price** (a quiet link under the price table
  that opens in place, never a pop-up) and **Suggest a store**. Both POST to `/api/report`
  (`src/lib/reports-github.ts`, `src/components/ReportForms.tsx`: the same two files in every site repo).
* They are filed in ONE **private** repository, `Specifxx/compare-reports`: one new JSON file per report at
  `inbox/<site>/<day>/…json`, created through GitHub's contents API with `REPORTS_GITHUB_TOKEN` (a fine-grained token
  with Contents read/write on that repo only, Vercel only). Private because the site repos are public and a note is a
  stranger's free text; the K Young reviews branch is public because reviews are meant to be read.
* Nothing about the visitor is stored: no email field, no IP, no hash of one (the per-visitor limit, 6 an hour, lives
  in the function's memory), and email addresses, IP addresses and phone-like numbers in a note are blanked before
  the write. A honeypot field swallows bots.
* Each write creates a new file (no read, no sha), so reports never race, and the commit subject never carries
  `[deploy]`/`[preview]`. The route is POST only: no page view or crawler runs it, so it costs nothing at rest.
* A daily job in that repo (`triage.yml`) keeps one issue per site listing what is still open, flags repeat
  reports of the same product and store, and warns before the token expires. A handled report is moved to
  `done/<site>/`. Until the token is set the route answers 503 and the form says to email the site's address.

## Visitor reports live on each site's own `reports` branch, not a private repo — 2026-10-31

**Owner:** "we don't need a private repo for this … just build it into each site … inside the public GitHub, it's
fine. As long as it's not reflected on the front end." This replaces the private `Specifxx/compare-reports` repo
of the entry before it; everything else in that entry (the forms, no email/IP, redaction, new file per report,
POST only, 503 until the token is set) still holds.

* Each site writes its reports to **its own repo**, on an orphan branch named `reports` (`SITE_REPOS` in
  `src/lib/reports-github.ts`): `inbox/<site>/<day>/…json`, moved to `done/<site>/…` once handled. The branch is
  never merged into `main` and never deploys: `git.deploymentEnabled.reports = false` in `main`'s `vercel.json`
  (pinned by `tests/reports-github.test.ts`) and the branch's own `vercel.json` turns deploys off as well.
* Nothing on any site reads the branch, so no report ever shows on a page. The branch is public with the source,
  which is why nothing about the visitor is stored and notes are redacted before the write.
* One token, `REPORTS_GITHUB_TOKEN` (fine-grained, Contents read/write on the twelve site repos only), set in each
  Vercel project for Production.
* The daily triage moved to RiftCompare (`Specifxx/TCGEmpire`): `.github/workflows/reports-triage.yml` reads all
  twelve `reports` branches through the API and keeps one issue per site there, plus a once-a-day "Reports digest"
  comment. Those issues are public, so they link to each report's file and never quote a note. It fails (and
  GitHub emails the owner) when a site has no `reports` branch, or the token stops working or expires within 14
  days (checked only when the token is also a TCGEmpire Actions secret). The ops monitor's job list watches it.

## 2026-10-31 — Every card and sealed link opens the quick view

Owner, 2026-10-31: "Whenever I click on any item … I want a quick view open like K Young." Only `ProductTile` carried
`data-qv`, so the other links to a product (home lists, movers, set tables, blog posts, search) went straight to its
page. `QuickView.tsx` now opens for any plain click on a link to `/card/<slug>`, reading the slug from the href when the
link has no `data-qv`, and `/api/quick` also returns `name`, `sub` and `img` for those. Links inside the quick view and
on the product's own page, and modified, middle and new-tab clicks, navigate as before. Engine change, identical in
Gundam, Lorcana and YGO Compare.
Gundam, Lorcana and YGO Compare.

## 2026-10-31 — Featured creators page (/creators)

Owner, 2026-10-31: add the Gundam Card Game creator phixtcg (Instagram and YouTube) to "our creators page", as
MTG Compare has. The engine now carries MTG Compare's `/creators` pattern: types and helpers in `src/lib/creators.ts`,
each site's hand-curated list in `src/content/creators.ts`, round avatars in `public/img/creators/` (cut to a circle
from the creator's own profile picture), a spotlight for the newest, a homepage strip (`CreatorsTeaser`, under the
top ad slot), a footer link and a sitemap entry. A site whose list is empty (Lorcana and YGO Compare for now) has no
page (404), no strip and no links. Static data, server HTML, `revalidate = 86400`. Creator links are followed and keep
the referrer (`rel="noopener"`, no `noreferrer`); nobody pays to be listed and a listing never touches store order.
Engine change, identical in Gundam, Lorcana and YGO Compare.

## eBay: local sellers and stated postage only (2026-10-31)

A WargameCompare visitor's feedback (the owner passed it on for every sister site): eBay rows from overseas sellers
carried postage that made "a lot of wasted clicks". The Browse search now asks for items located in and delivered to
the market's own country (`itemLocationCountry`, `deliveryCountry`) and sends the buyer's country and a central
postcode as `contextualLocation`, so eBay quotes real postage. `pickBest` keeps only a listing whose postage eBay states,
in the market's currency, and still picks the cheapest delivered. A stored eBay row without a stated postage (the older
any-seller search) is no longer shown (`decodeOffer`); the rest are searched again on their usual rotation. Same change
in Lorcana Compare and YGO Compare (engine).

## Christmas theme (engine): 1 November to Boxing Day (2026-11-01)

Owner, 2026-11-01: every Compare site gets a Christmas theme after the Halloween one, each its own take. Engine change, same in Lorcana Compare and YGO Compare: snow over the home hero, the corner art on the right (the hero text is left-aligned), a Santa hat on the header icon, and a gift pill whose words come from `SITE.christmas` (Gundam "Operation Christmas", Lorcana "A Christmas wish upon a star", YGO "Holiday Duel").

The season window is fixed in `src/lib/season.ts`: 1 November to 26 December, every year, by the visitor's own
date, stamped on `<html data-season>` by an inline boot script before first paint. `?season=christmas` previews it out
of season and `?season=off` hides it in season. Every decoration is CSS-gated on that attribute, `aria-hidden`,
`pointer-events: none`, painted under the content (never over a price or a button), animated with `transform`
only, and stopped under `prefers-reduced-motion`. The page's content and links stay in the server HTML; the season
adds no request, no script beyond the boot line and no database or data read. The shared rules sit between
`xmas-common:start` and `xmas-common:end` in `globals.css` (identical on every sister site); this site's colours sit in
the `xmas-site` block after it. Art is eight small SVGs in `public/xmas/`. To end it early, move the `to` date; after
Boxing Day it switches itself off.

## 2026-11-01: A beta community forum, no accounts, posts in this repo

The owner asked for "user forums ... you don't need to be able to sign in ...
put your name down ... it'll save your name ... all of this is public data ...
keep it within each website's repository", on every site, to give the sites a
reason to come back that search rankings alone don't. `/forum` (docs/forum.md):

- **Storage:** `forum.json` on this repo's public orphan branch `forum`
  (never deployed: its own vercel.json, plus `deploymentEnabled.forum: false`
  here). Written only by `POST /api/forum` with the visitor-reports token;
  a write reads the file's sha and retries when two posts race.
- **Cost:** pages read the file from raw.githubusercontent.com inside their
  normal cache life, never per visit; the browser fetches the newest copy from
  GitHub directly, so a new post shows in minutes with no deploy, no function
  and no database. Rebuilding pages for posts would have meant a build per post.
- **Spam:** honeypot, a 2.5 s minimum on the form, per-visitor limits (4 per
  10 min, 20 a day, 4 threads a day) and a per-instance cap, all in memory; no
  IP, email or hash is stored, and emails/IPs/phone numbers in posts are
  blanked. Links to other sites and slurs or strong profanity are HELD (filed
  under `held/` and flagged in the daily reports triage), never published.
- **Not dead when empty:** the site's topics with a line and a few prompts;
  never an invented post.
- **SEO:** threads are in the server HTML; a thread is noindex until it has a
  reply, the forum page until any thread has one; indexed threads carry
  DiscussionForumPosting JSON-LD.
- **Moderation:** the owner asks Claude; a post is removed by an edit to
  `forum.json` (`removeFromForum` in `src/lib/forum/core.ts`).

## 2026-11-01: Creators, "How to work with us"

Creators kept asking the owner how we'd like the site promoted, so /creators
now answers it in a "How to work with us" section (`#work-with-us`). Owner's
terms: flexible, low expectations, no contract, script or quota; any one of
three is plenty: link the site (plus their creator code where the site has
codes, RiftCompare only), a shout-out in their normal content, or a
walkthrough/review of the site. They call us their **partner**, never
"sponsor": we don't pay them for a mention. On our own pages they stay
"featured creators" ("partners" here still means affiliate links). The
section asks them to say it's a partnership (FTC/ASA), lightly. The
owner's ready-to-send replies live in the project's creators playbook, not
in the repo.

## 2026-11-01 — Attribute hub pages (/cards/<facet>/<slug>)

Bill asked for more SEO-indexable hubs on every site. The engine now builds a
price list per value of a card attribute named in `SITE.cardHubs` (off by
default): Gundam's colours, card types and traits; Lorcana's inks, franchises
(the Disney film), classifications and card types; YGO's attributes and monster
types. Each facet also gets an index at `/cards/<facet>` with live counts,
median and top card. Only values with `minItems` cards (default 12) get a page,
so the sitemap never lists a thin hub; catch-alls ("Standard Characters",
"Lorcana") and a data typo ("Warior") are excluded. Pages are `revalidate =
86400` with an empty `generateStaticParams` like the rarity hubs. Card pages
link each attribute to its hub, and the `{{attrstats:FACET}}` blog token draws
the comparison table, so posts link the hubs instead of repeating them (a post
never lists the cards a hub lists: [[seo-split-pages]]).


## Contact address: compareempire@gmail.com — 2026-11-01

The owner: "the sites that they don't [have their own email], just use compareempire@gmail.com", and visitors "can
just email us directly". `supportEmail` moves from riftcompare@gmail.com (another brand's inbox) to the Compare Empire
family inbox, shown in the footer and on `/contact`. No mail service is added.
## 2026-11-01: eBay and Amazon rows look like the other price rows

The owner: "the ebay and amazon links should blend in and look exactly the same as the other price rows … reflect that
change on the other sites that require it." Paid marketplace rows (eBay, Amazon, and TCGplayer where it is pinned) keep
their place and their "Ad"/paid-link label, but lose their brand tints and brand-coloured buttons: they use the same row
and the same button as a store. They are still never counted as a store and never re-ranked by commission. This
reverses the 2026-10-30 "bright, catchy colour" pinned rows; eBay ad strips and panels outside the price rows keep
their own look.

## 2026-11-01 — The US comes first in the eBay plan

Owner, 2026-11-01: "the eBay API for all websites should also prioritise the US." The plan already gave the US 75%
of the day's calls; two gaps remained. Slots the UK and Australia could not use (everything there checked in the last
12 hours) were simply not spent, and nothing pinned the US to run first. `planEbayRefresh` (engine, all three sites)
now plans every US call before any other market's, so a quota stop mid-run cuts the UK and AU, never the US, and hands
the other markets' unused slots to the US's next-ranked products. Shares, floors and intervals are unchanged.

## A fourth engine site, and two options it needed — 2026-11-01

Cyberpunk Compare (`Specifxx/cyberpunkcompare`, cyberpunkcompare.com) runs this
engine too; `engine.json` lists four repos and every footer links it. Two
options were added for it, both off unless a site sets them: `setEditions`
(one set printed as Beta and Retail under identical names: a title counts for
an edition only when it names it, the default edition otherwise, and never
when it names two; store matching and the eBay pass both apply it,
`tests/set-editions.test.ts`) and `rarityNames` (TCGplayer rarity codes
spelled out at import). A fourth number style, `plain` ("001", "B001"), is its card numbering.
`markersAgree` now also accepts a title word that is
one word of the product's rarity ("Iconic" for "Iconic Legend"). It uses its
own eBay app (owner); this site's eBay budget is unchanged.

## 2026-11-02 — Self-updating price report

The owner wants growth that runs without him ("a more passive, working in the background solution"): no daily Reddit
posts. Links are the passive lever, and outreach needs a page worth linking to. `/price-report` is that page: one URL
for good, rebuilt from the committed data every release (`src/lib/market-report.ts`, pure, tested), so nobody writes
it. It says how often a US store undercuts TCGplayer's market price on cards from $5 and sealed from $10 (USD against
USD, never converted), lists the most valuable sealed products a US store has in stock (cases left out: almost none
are stocked), counts products in stock per market, shows the 30-day movers (7-day until a month of history exists) and
ends with a citation line. `revalidate = 86400`, in the sitemap and footer. The daily outreach task offers it to
writers and creators.

## 2026-11-02 — Black Friday page

`/black-friday` lists today's in-stock US store prices 8–60% under TCGplayer's market price (the same
`deals()` as the homepage and Deal Finder, stores only: eBay and Amazon rows are left out), sealed first, then cards, one row per product. One URL kept
every year so links and rankings carry over; it must be indexed weeks before the day (27 November 2026),
so it ships now. The homepage links it from 1 November to a week after Cyber Monday; the footer and
sitemap always do. Never a "was" price, a countdown, "ends soon" or an invented sale: we only know what a
store asked when we last read it. Dates and the split are pure (`src/lib/black-friday.ts`, tests in
`tests/black-friday.test.ts`). Part of the passive-growth plan (owner, 2026-11-02: no daily Reddit posts).

## 2026-11-02 — Free price widgets

`/embed/card/<slug>` is a live price badge any blog, deck guide or store can put in an `<iframe>`: the cheapest in-stock
store price in the chosen market (`?market=`, US by default; never TCGplayer, eBay, Amazon or a pre-order), else
TCGplayer's market price labelled as such. `/embed` lists the snippet (the iframe plus one plain text link, the only
part search engines credit) and a plain-HTML badge for the stores we compare. The daily outreach offers the widget
instead of asking for a link (owner, 2026-11-02: growth must be passive). The badge is a route handler reading only
`src/lib/data.ts`, noindex, cached a day by its CDN header; a missing slug answers 404 with a 5-minute cache.
RiftCompare has had the same widgets since 2026-09.

## 2026-11-02 — The monitor reports to Empire HQ; only red mails

The owner asked for one Monday email instead of a mail per site (the control tower, approved 2026-11-02). The ops
monitor now writes every result to `ops-status.json`, and its workflow force-pushes it as `status.json`, one orphan
commit, to this repo's public `ops-status` branch (never deployed, `vercel.json`). RiftCompare's ops monitor reads it
every three hours for Empire HQ (riftcompare.com/admin/hq) and the one Monday report, and mails the owner itself if
the file goes quiet for a day (a stopped monitor cannot mail). Only a FAILED check fails the run, which is GitHub's
email to the owner; warnings wait for HQ and Monday. The file carries status and the monitor's own sentences only,
the same as the public Actions log.


## 2026-11-02 — An announced set with written copy gets its pre-order page before any store lists it

`/preorders/<slug>` already built itself for every upcoming set with a sealed product. The gap was the months between
an announcement and the first store listing, when "<set> pre-order" is already searched: Gundam's GD07 Blazing Fist
had copy in `src/content/preorders.ts` but no page. `preorderSets` now takes a `curated` test, and `preorderSetList`
passes "has an entry in `PREORDER_COPY.sets`": such a set has its page while upcoming even with nothing sealed, saying
plainly that no store lists it yet. Promo groups and placeholders have no copy, so they still need a sealed product.
The header strip ("pre-orders are open") still waits for a real listing. Engine change, the same in all four repos.

## 2026-11-02 — Seasonal sale pages

`/boxing-day`, `/january-sales` and `/lunar-new-year` (owner-approved growth plan, 2026-11-02): one URL
each, kept every year like `/black-friday`, built weeks ahead so Google has indexed them before the day.
Dates, the year a page is about (it rolls over a week after the event) and the homepage window are pure
in `src/lib/sale-seasons.ts` (tests in `tests/sale-seasons.test.ts`); Lunar New Year is a published-date
table to 2040 (6 February 2027). The site covers several countries, so no page reads as one country's:
the opening sentence names every market we have stores in, and the page has one section per market,
in that market's own currency, never converted. Each section lists `storeDealsIn(market)`: the cheapest
in-stock store at least 10% (and at most 45%: past that it is likelier a wrong match than a sale) under
the median of three or more stores there, stores only; the US section also keeps the Black Friday
page's under-TCGplayer `deals()`. Never a "was" price, a countdown or an invented sale. The footer and
sitemap always link them; the homepage only from a few weeks before each event to two days after.

## 2026-11-02 — Price alerts through RiftCompare's shared service

The owner chose "Yes, one shared service" for email price alerts on the sister sites. This reverses part of
"No accounts, no database, no email" (2026-10-25): the site still has no accounts, no database and no mail key, but
the card page now has an "Email me when the price drops" form.

- **The form** (`components/PriceAlertForm.tsx`, the same file on every sister site; `PriceAlert.tsx` picks the
  visitor's market) posts `{site, productId, region, email, targetCents}` straight to
  `https://riftcompare.com/api/sister-alerts`. RiftCompare keeps the address (its own Neon project, private tables),
  sends one confirmation email (double opt-in), then checks daily. This site stores nothing and holds no key.
- **The prices** come from this site's own static `/alert-feed.json` (`lib/alert-feed.ts`), built with each deploy
  from the same files the pages read: per product, the lowest in-stock store or TCGplayer offer in each market, in
  that market's currency, never eBay, never converted; plus up to five of the site's own deals (store price under
  TCGplayer market) that another card site's alert email may end with. Served from the CDN (`revalidate` 86400),
  so it costs no function call.
- **Behind `SITE.priceAlerts`** (on for Gundam, Lorcana, YGO and Cyberpunk); the site's `key` must be registered in
  RiftCompare's `lib/sister-alerts/sites.ts`. The privacy page says what the form sends and links to RiftCompare's.
- RiftCompare's `sister-alerts.yml` fails (and its ops monitor reports it) when a site with alerts serves no fresh
  feed, so a broken feed here shows up there.

## Share buttons and shared lists (2026-11-02)

The owner wants word of mouth to drive growth. Every card and sealed page and
the quick view get a Share button (`components/ShareButton.tsx`): the phone's
own share sheet, else the link copied, no pop-up, no reward, no account. The
message names the real price gap in the visitor's market (`priceGap` in
`lib/share.ts`: cheapest and dearest in-stock item price from two different
sellers, never converted). The card page's share image
(`card/[slug]/opengraph-image.tsx`) draws the same gap for the US, the page's
baseline market; it is drawn on first request and kept a day (empty
`generateStaticParams`), so only cards someone shares cost a render.

Best Basket results get "Share this list": `/list?i=<id>*<qty>.<id>…` carries
the list in the URL (nothing stored), and `/list` is one static, noindex shell
that prices it in the visitor's market through `/api/basket`.

Every shared link carries `utm_source=share&utm_medium=<card|sealed|list>`.
The button sends a Vercel `share` event and `ShareArrival` one `share_visit`
event per tab when a shared link brings someone; RiftCompare's growth report
counts both per site. robots.txt allows `/*utm_source=share` (it blocks other
query strings) because X's and Reddit's preview fetchers obey robots.txt.

## Sites that grow each other: the family feed, cluster blocks and short footers (2026-11-02)

Owner, 2026-11-02: "We need each site to help each other grow as a team effort", and the
footer family lists were "a bit convoluted … I'm wondering if it actually helps". Plan:
"Sites that grow each other" in the consolidation doc (https://claude.ai/artifact/QjrWGrfBqH4sKctwdjwptK).

- **Three clusters** (`src/lib/family-network.ts`, the same file in every repo): card games
  (Rift, OP, Dex, MTG, Gundam, Lorcana, YGO, Cyberpunk), hobby (Wargame, Figure, Gunpla on
  Gundam Compare) and tech (Compare Empire, CamCompare). KaeYoung stays out.
- **The family feed.** Each site's own daily data job writes `family-feed.json` (its best real
  deals and pre-orders today, per region) beside the data it already commits, and copies its
  cluster sisters' feeds from raw.githubusercontent.com into `family-cluster.json`. Pages read
  the committed file: no database of another site, no request-time fetch, no new function. A
  feed older than four days, from the wrong site, with a link off its own host or a saving that
  isn't the arithmetic of its two prices is dropped (`validFeed`), so a block shows less, never a guess.
- **One block per page**, on the deals, Black Friday and pre-order pages: one tile per sister with
  its best item in the visitor's region, else the US price in its own currency. Labels never name
  a country. Plain followed links inside a cluster.
- **Footers: one short line.** The sites of our own cluster by name, then one "A Compare Empire
  site" link to https://compareempire.com/network, which lists every site. Why: nothing counts
  footer clicks, footer links get few, and Google gives little weight to sitewide links between
  one owner's look-alike sites (12 sites all cross-linked in every footer is the pattern it can
  read as a link scheme). Cross-traffic should come from the price blocks, which people have a
  reason to click.

## 2026-11-02 — Amazon Associates: following the Operating Agreement's Dos and Don'ts

The owner sent Amazon's own "Operating Agreement: Top Dos and Don'ts" page (2026-11-02: "make sure you
are following these instructions for all amazon affiliates"), and every site was audited against it.
The rules we keep, on every Compare Empire site:

- **Disclosure beside every Amazon link** ("Ad" / "Paid link"), and Amazon's statement "As an Amazon
  Associate I (we) earn from qualifying purchases." in the footer of every page.
- **Amazon's trademark notice** in the footer of every page: "Amazon and the Amazon logo are trademarks
  of Amazon.com, Inc. or its affiliates." No Amazon logo, screenshot, review or Amazon's own colours
  (its orange): the page "Don't use style or color of Amazon site which may cause confusion".
- **Links lead to a specific product** (an ASIN, or a search for that exact product's name), never a
  category or generic search: "All the links or buttons on your site should take customers to specific
  products on Amazon."
- **No Amazon link in a pop-up or layer**: the quick views show none; product pages carry the row.
- **Never Amazon prices in price tracking or alerts** ("Don't track prices or set price alerts"), and no
  Amazon link or trademark in any email, SMS or printed material.
- Every link tagged, rel="sponsored nofollow"; no incentive (cashback, discount) for buying through it.
- Engine: the footer carries the exact statement and trademark line; the quick view API sends no Amazon
  search; the Amazon row's button says "Check price" (not "View deal"); /go answers `no-store`.

## 2026-11-02 — Region switcher in the hero, with drawn flags

Owner: "the region switcher must be more prevalent on all sites, on the main home page hero, and have the
flags as well". The homepage hero now has a "Prices for" row of every region (flag + name, code on phones;
`MarketChooser`), the header menu shows the flag and code of the region in use (a native select laid
invisibly over them, so it stays keyboard- and screen-reader-friendly), and the price table's region pills
carry flags.

- **Flags are inline SVG (`src/components/Flag.tsx`), not emoji and not image files.** Windows draws a flag
  emoji as two letters ("US"), and image files would be new requests and hosting. No ids or clip paths, so
  a flag works inside a closed menu and many times on a page. The same file is in every Compare Empire
  repo that has a region switcher; keep the copies identical.
- Wording stays region-neutral: "Prices for", "Choose your region", never one country's spelling or name.

## 2026-11-02 — At most one production build every 12 hours, and no branch but production deploys

**Why.** The owner capped Vercel spend at $5–6 a day across every site. 1 November cost $11.82 (normally
$2–4), and Build CPU was the largest line ($4.26), followed by CDN requests and ISR writes, which every
build multiplies (a deploy empties the page cache, so the next crawl re-renders and re-writes every page).
The `[deploy]` gate itself held; its premise did not: sessions landed 7–14 `[deploy]` commits a day per site
(manual "release now" runs and `[deploy]` in merge subjects), RiftCompare, OP, MTG and DexCompare alike.
Compare Empire's site built on every push to its production branch (84 commits that day) and CamCompare on
every three-hourly price commit, because neither had the gate.

**What.**
- `scripts/vercel-ignore-build.sh` skips a production `[deploy]` commit when the last production
  deployment (`VERCEL_GIT_PREVIOUS_SHA`, set by Vercel in that step) is under 12 hours old; the commit
  rides the next release. `[urgent]` in the SUBJECT overrides it, and only when the owner says a release
  cannot wait. An unset or unreadable last deployment builds (fail open). `tests/deploy-gap.test.ts` pins it,
  and the file is the same in every Compare Empire repo.
- `vercel.json` `git.deploymentEnabled` starts with `"**": false` and enables only the production branch
  (Vercel: when a branch matches several rules, any `true` wins). No preview is built for any branch or pull
  request, `[preview]` included; the older per-branch `false` entries stay for orphan commits' own copies.
- So "push to prod" means land on the production branch; the release reaches visitors within a day.

## 2026-11-03 — Footers link only card sites to card sites; every other site lists no sisters

The owner asked whether linking every Compare Empire site together helps or is a risk for search and for how the
sites look. Verdict: a sitewide footer link between sites one person owns carries little ranking value (Google
discounts it), and a mesh of unrelated sites (camera, appliance and figure sites in a card site's footer) can read
as a link network and looks odd to a reader. The owner said do it.

- `footerSisters()` in `lib/family-network.ts` (same file in every repo) now returns the other card sites for a card
  site and nothing for any other site. Gundam's Gunpla side no longer pulls WargameCompare and FigureCompare into its
  footer; the engine footer's heading is "Other card games".
- WargameCompare, FigureCompare, CamCompare and Compare Empire show no sister list in their footers, only one
  "A Compare Empire site" link to compareempire.com/network (Compare Empire: its own /network), the one page that
  lists every site. KaeYoung still links none.
- Anchors stay the brand name only, and links stay plain followed links: they are honest links between sites with
  one owner, not paid, so no `sponsored`/`nofollow`.
- Kept: the "Other card games" / hobby / tech price blocks on deals, Black Friday and pre-order pages
  (`clusterSisters`). They sit on a few pages, show real prices a reader of that page may want, and are not sitewide.
## 2026-11-03 — The daily Price Duel: a sharing loop, not another push

**Why.** Every growth lever so far (outreach, posts, hubs, widgets, Bluesky) adds a fixed number of
visitors, so traffic grows in a straight line. The share buttons shipped on 2026-11-02 were tapped 14 times
in their first week across all sites and brought 0 visits: nobody shares a price comparison. People share a
score. A daily puzzle that is the same for everyone (the Wordle loop) gives players something to paste into
Discord, group chats and Reddit every day, and each paste is the invitation for the next player.

**What.**
- `/daily`: ten pairs of cards, tap the one worth more at TCGplayer's US market price (`refCents`, never
  converted, never a store price). Puzzle #1 is 2026-11-03 (`DAILY_EPOCH`, never changed: shared results
  carry the number); a new one at midnight UTC.
- No function, no database, no extra build: the page is ISR (a day, like every tool page) and carries the
  next seven days' puzzles; the client picks today's by UTC date. Cards are chosen by a hash of (day, id), so
  a build that adds or drops a card leaves a day's pairs almost unchanged, and a pair's prices are 1.25 to 8
  times apart, so a day's price moves don't flip an answer. Cards under US$1 or over US$2,000 and token sets
  are left out (`src/lib/daily.ts`, `tests/daily.test.ts`).
- The share text is the number, the score, the emoji grid, the streak and the link with
  `utm_source=share&utm_medium=daily`; it names no price, so it spoils nothing. Progress and the streak live
  in localStorage only. Events: `daily_done { score }` and `share { medium: daily }`, read by RiftCompare's
  growth report like every other share.
- Measure: share taps and share visits with medium `daily` in the weekly growth report. Drop it if it brings
  nothing in four weeks.

## 2026-11-03 — The Price Duel as a widget

**Why.** The growth plan's fourth loop: a widget on a creator's or club's page shows our name to their audience,
so it grows with their traffic. Creators want something that changes daily more than a static price badge.

**What.** `/embed/daily` is a script-free HTML widget: today's puzzle number and first pair (art and names,
prices hidden) and one link to `/daily?utm_source=embed&utm_medium=daily`. A route handler reading the date, so
its only cache is the CDN header, held until midnight UTC (`secondsToUtcMidnight`). It reads the same pool as
`/daily` (`src/lib/daily-data.ts`). The snippet is on `/embed` with the iframe and one plain text link.

## 2026-11-03 — Sealed-first, on this engine: the sitemap lists cards from $20

**Why.** The owner asked whether YGO Compare should move to DexCompare's and MTG Compare's sealed-only model,
since most old Yu-Gi-Oh! cards have no demand and seemed to be costing money. Measured that day:
- **Cost:** Vercel charged this project A$4.59 in the week to 2 November (RiftCompare's growth report).
  Card pages are never prebuilt (empty `generateStaticParams`), so an unvisited card costs nothing; the
  catalogue is not the bill.
- **Money:** A$39.93 earned that week, A$38.40 of it eBay sales from the pinned pre-order rows (sealed).
- **Google, 90 days:** 7 clicks and 562 impressions in all. Card pages took 3 of the clicks (a A$1.35 card,
  an unpriced qualifier stamp and a US$94 Starlight Rare); 60 card pages had any impression, none ten.
  Google has crawled little of the 6,100-card sitemap.

**What.** No engine change: this engine already has sealed pages, the pre-order pages that earned, and the
homepage sealed shelf. Removing singles would delete pages that brought half the Google clicks and save
almost nothing. Instead the sitemap points Google at sealed first: every sealed product, set and hub, and
cards from US$20 (`sitemapMinCardCents` 2000, about 2,200 cards, the floor eBay already uses) instead of $5
(6,100). Every card page stays live, indexable and linked from its set. Widen it again once Search Console
shows the sitemap mostly indexed. Recheck with the 2026-11-25 review.

## 2026-11-03 — The quick view shows the product's own link

**Why.** Owner: "quickview popup should have a link change as well for all sites, instead of using the same link". The
pop-up kept the list page's URL, so a copied or bookmarked link lost the product, and Back left the page instead of
closing the pop-up.

**What.** Opening a quick view pushes the product page's own existing URL (/card/<slug>) with `history.pushState`
(`src/lib/quick-view-url.ts`, the same file on every site). Back closes it and restores the list's URL, Forward reopens it,
closing it (×, Escape, the backdrop) steps back, so the history never fills with pop-ups. "See price history and details"
only hides the pop-up and navigates to the URL already shown, which Next turns into a replace: Back from the product page
goes to the list. The entry copies Next's own history state (`__NA` and the router tree), so the app router passes the
push through and the page under the pop-up never re-renders.

**SEO.** No new URL exists: the link is the canonical product page, which a reload, a share or a crawler gets in full
server HTML. Never a `?view=` or `#` variant (duplicate URLs, extra CDN copies). Pinned by `tests/quick-view-url.test.ts`.
## 2026-11-03 SEO audit: alt text, homepage title brand, ItemLists (engine)

Bill's network SEO audit (homepages only) found empty `alt` on product photos on every engine site and no brand in
Cyberpunk's title ("Cyberpunk TCG Card Prices — Compare 160 Stores": the long game name pushed " | Cyberpunk Compare" past
60 characters, and `fitTitle` then took the bare title). Every product photo, search thumbnail, ad tile and the logo now
has descriptive `alt` (the name). The homepage title ladder tries every candidate WITH the brand before any without, so
Cyberpunk reads "Cyberpunk TCG Card Prices — 160 Stores | Cyberpunk Compare". The homepage lists its shelf and chase cards
as an ItemList and sealed hubs got one like set pages'. Already in place and kept: Product + AggregateOffer on card,
sealed and kit pages, BreadcrumbList on every deep page, Organization/WebSite/FAQPage on the homepage, llms.txt.
hreflang is deliberately absent: the market is picked in the browser on ONE URL per page, so there are no regional
alternates to declare. `tests/seo-audit.test.ts` pins it.

## 2026-11-03 Sealed hero on the homepage (engine option `homeSealedHero`)

Bill: "if sealed products are driving most of our sales on some of our websites then for those websites we must make it
a big part of the home page and attention grab". The growth report for the week to 2026-11-02 says which: YGO Compare
earned A$39.93, A$38.40 of it from `preorders_pinned` eBay (sealed pre-orders); DexCompare and MTG Compare are
sealed-only and already open on sealed; OP Compare's money came from the card quick view and RiftCompare's from cards
and pre-orders together, so neither changes. On YGO the homepage opened with card ad strips and showed sealed fourth.

`SITE.homeSealedHero` (off by default) puts `components/SealedHero.tsx` straight under a shortened title block (on a
phone the header already has search and market, so the hero's paragraph, market chips, search box and button row are
hidden there): the newest booster box as a spotlight with its photo, cheapest store price, a Buy button through `/go`
(`home_sealed_hero`, `home_sealed_preorder`) and a labelled "Ad" eBay line (`home_sealed_hero_ebay`), then six more
boxes and each set on pre-order with its boxes. It replaces the plain sealed shelf. Built by `lib/sealed-hero.ts` from
the same committed data (a few set shards, no new read on any other page), every market's prices sent and the
visitor's picked in the browser like every price island. Store prices only in their own currency; eBay, Amazon and
TCGplayer are never "the cheapest store". A saving is shown only when real: the cheapest store against the middle
in-stock store of that market (3+ stores, 5–45%), or in the US against TCGplayer's market price (3–45%).
`tests/sealed-hero.test.ts` pins it. On for YGO and Cyberpunk (a sealed-first launch); Gundam and Lorcana have no
affiliate sales yet to say either way, so they keep the shelf. Judge it by `home_sealed_*` tags in the growth report.

## Rate us and "What people say", run by RiftCompare (2026-11-03)

Engine change, in all four repos. The owner wanted RiftCompare's rating pop-up on every site, each site's reviews public, and
every written review approved in RiftCompare's admin; star ratings count at once. The site stores nothing: the corner card
(`components/site-reviews/RateCard.tsx`, in the root layout) posts cross-origin to `https://riftcompare.com/api/site-reviews`
(keyed by `SITE.key`, which must be on RiftCompare's list), and the homepage's "What people say" reads the score and approved
reviews from `https://riftcompare.com/api/site-reviews/<key>` in the browser (public JSON, CDN six hours): no function, no data
read, no build step. The card copies RiftCompare's corner card, not its rating drive: never on arrival, after 4 pages and 3
minutes or on return from a store tab, at most three times 14 days apart, always closable; "Rate us" in the footer opens it.
While no ad script is on the page it says "We don't run banner ads, so if this helped, please leave us a review." (owner, same
day). No email asked for, never review markup. RiftCompare's DECISIONS.md, "Every site's reviews, approved in one queue".

## Amazon is the third pinned row (2026-11-03)

Engine change, in all four repos. The owner wants Amazon on every site "up there with eBay and TCGplayer", as "the third
row out of the three". The sealed product table's Amazon row (a tagged search of the visitor's own Amazon, no price) used to
sit right under the first eBay row, so on a product where eBay led it came before TCGplayer. `PriceTable` now puts it after
the last pinned row (eBay and TCGplayer, the cheaper first), or first when neither is shown. Still sealed only (a single
card's Amazon search finds the wrong thing), still product pages only (no Amazon in the quick view), never ranked, never
the cheapest.
## 2026-11-03 — Engine: several games on one site (`SITE.lines`), "series" numbers, BandaiCompare joins

BandaiCompare (`Specifxx/bandaicompare`, bandaicompare.com) runs this engine for three games at once: Union Arena,
Dragon Ball Super Fusion World and the Digimon Card Game. The engine gained, all off by default: `SITE.lines`
(several TCGplayer categories in one catalogue, each set tagged with its game, a hub per game at `/games/<slug>`,
per-game eBay words and TCGplayer links, ad strips that stay inside a game), `NumberStyle` "series" (Union Arena's
"REZ-1-053" beside the "code" numbers) and `SITE.disclaimer` (a not-affiliated sentence in the footer, /about and
/terms). This site sets none of them, so its pages, slugs and matching are unchanged. BandaiCompare is in the
family registry and in `sisterSites`; the sister-sites test now allows eleven or more. BandaiCompare's
DECISIONS.md has the reasons.

## The engine looks like RiftCompare: left rail, one concise homepage, one small ad pair (2026-11-03)

Engine change, in all four repos and BandaiCompare. The owner: "I kind of don't like the card engine … way too square …
too many ads … the homepage could be sorted much better … way too convoluted, make it much more concise", with
RiftCompare's homepage as the gold standard (minus accounts and Pro). What changed, and why each way:

- **A left navigation rail** (`components/SideNav.tsx`, `lib/nav.ts`) from 1024px up, like RiftCompare's, Dex's and OP's:
  the logo, a feature filter, and every section in three groups (Prices, Free tools, Guides & news). The header keeps the
  search, region and theme and, below lg, the logo and a scrolling row of the main sections. The page keeps
  `--sidenav-w` (15rem) of room (`globals.css`, `tests/sidenav.test.ts`). Every link is server HTML.
- **Rounder** (`tailwind.config.ts`): md 8, lg 12, xl 16, 2xl 20px; pill buttons and chips; cards rounded-2xl. Nothing
  else about the colours changed, so each site's own `src/content/site.css` still rules its look.
- **The homepage in RiftCompare's order**: a centred hero (logo, "<game> Card Prices", the promise, the search, region
  pills, six trending chips, one stat line), then Today's top deals, sealed, the newest set's chase cards, What people say,
  Guides, the FAQ. Gone from the page: the ad strips under the hero, the AdSense slot, the creators card, the Free tools
  grid, pre-orders, movers and set grids (all one click away in the rail). Every URL, title, description, H1 phrase,
  JSON-LD block and FAQ stayed, so nothing indexed moves.
- **Ads only where a visitor is already looking at a product** (owner: "get rid of the ads under the hero … have them
  show up on every card page and quick view open … a smaller section"): the small eBay + TCGplayer pair
  (`CompactCardAds`) under a card page's price and inside the quick view (`/api/quick` now carries six tiles each); the
  full-size strips, the homepage pair, the set-page pair and the site-wide footer pair are deleted. This overrides the
  2026-10-28 plan to measure the strips on 11-10. `/go` tags keep the `-mini` names, so the Monday digest still adds up.
  Never Amazon in the quick view (Amazon's agreement forbids it in a pop-up); nothing here changes that.
- **A living hero** (`components/HeroSparks.tsx`): drifting motes in the site's own colours that part around the pointer,
  a soft light under it, and a burst of sparks on a click or tap. One canvas, aria-hidden, under the content; it stops
  for reduced motion and while the hero is off screen. Sections ease up as they scroll in (`.sd`, `.sd-stagger`):
  scroll-driven CSS view timelines, transform only, never opacity, so no content is hidden from a crawler or a browser
  without them.
- **The creators bubble** (`components/creators/CreatorsBubble.tsx`): a small pill in the hero's corner into `/creators`
  (RiftCompare's), on sites with creators; the big homepage card is gone.

## A card's headline price is what it sells for; empty tools stay off the rail (2026-11-03)

Engine change from BandaiCompare (its DECISIONS.md, same date): `referenceCents` is TCGplayer's market
price only, never its mid or low (a product nobody has sold has only one seller's ask, and a $28,000
ask topped every "most valuable" list there). A product without a market price has no headline price
and ranks nowhere. Deals come from stores only, never an eBay row. Movers, Rising Cards and the monthly
report leave the rail, phone row, footer and tools hub until a week of history exists (`historyOn()`).
`tests/reference-price.test.ts`.

## Zero-data card pages are noindex; a schema price is good until tomorrow (2026-11-04)

From the owner's Gemini SEO research (the 20-action plan, 2026-11-04): a programmatic page with nothing of its
own is what Google's scaled-content and soft-404 rules describe. A card page with no TCGplayer market price AND
no store or eBay listing now carries `noindex, follow` (`src/lib/indexing.ts` `cardIndexable`, used by
`/card/[slug]`): still reachable and still passing links, out of the index. Cards of an upcoming set are kept
(no price because the set is not out; reveal-week searches are theirs), pack inserts stay out as before, and
nothing is deleted or moved (owner, 2026-11-03: narrow, never delete). The sitemap rule (`sitemapMinCardCents`)
is unchanged and stricter, so no sitemap URL is noindex. The card page's `AggregateOffer` also carries
`priceValidUntil` = tomorrow, as RiftCompare's does: prices refresh with the daily import. The rest of the
plan was already in place (Product + AggregateOffer, set hubs with set value, `/methodology`, tiered sitemaps
with lastmod, "Prices checked" times, llms.txt, no sister footers) or declined: EV calculators (no verified
pull rates, and we never invent a number), graded-tier pages (no graded data), footprint "isolation" (one
engine on purpose), /de and /ja editions (not yet). `tests/seo-audit.test.ts`.

## 2026-11-04 — No Product markup without an offer

Search Console (owner, 4 Nov) showed gundamcompare.com with 20 invalid Product
snippets, all "Either offers, review, or aggregateRating should be specified":
cards with a TCGplayer reference price (so indexed) but no in-stock US store
listing, for which the card page emitted a Product with `offers` undefined.
Google treats that as an error, not a thin item. The card page now renders the
Product block only when at least one in-stock US offer backs it (engine change,
synced from Gundam Compare); a card with only a reference price has no Product
markup rather than an invalid one. `tests/seo-audit.test.ts` pins it.

## 2026-11-04 — Big-store gap: stores from the per-region research

The owner asked for every big store captured with no gaps, on every site. Research per region named 16 readable TCG
hosts not in `src/content/stores.ts`; `scripts/probe-stores.ts` on a runner read each. Added: **Eclipse Games** (AU, `english-yu-gi-oh-tcg`), **Hobbyco** (AU, `yugioh`: 34 products), **Eclipse TCG** (EU, `yu-gi-oh-1`) and **Magic Traders** (EU, `yu-gi-oh`: 24), all sealed. Card Giants (US) was read but its Yu-Gi-Oh! collection is repacks and mystery boxes, never a real product; the other
candidates (Cura Cards, Games Paradise, Gumnut, Jenes, Card Chasers, Capybara, Card Arena, Games Haven, Jeux Kingdom,
OBO, Leisure Games) have no collection for this game. Site content only: nothing in `engine.json` changed.
Not addable, and why (the same list every card site hit): the biggest US and UK names run platforms with no public feed or a robots.txt that forbids reading — BigCommerce (Star City Games, Game Nerdz, Game Goblins, ToyWiz, Magic Madhouse), CrystalCommerce stores whose robots.txt disallows everything (Three Kings Loot, Carta Magica, Gamekeeper, The Connection, Card Titan, Collector's Cache, Nerd Rage, Pastimes), bot walls that answer 403 or a Cloudflare challenge (Chaos Cards, Big Orbit, Wayland, Firestorm, Mighty Ape AU and NZ, Gamesmen, EB Games, MTG Mate, Imaginaire, Le Valet, Bazaar of Magic, FantasyWelt, Keepseven, Nedgame, Poromagia, Dave & Adam's, Pro-Play, Pokémon Center, Red Hobby) and custom storefronts (Card Kingdom, CoolStuffInc, ABUGames, CoreTCG, Ideal808, Noble Knight, Miniature Market, Play-in, Parkage, Agora Hobby, Hobby Master NZ). A bot wall is never worked around. A BigCommerce reader would unlock the most (Star City Games, Miniature Market, Game Nerdz, Magic Madhouse, Game Goblins) and is the next adapter worth writing.

## 2026-11-04 — List your store: stores come to us

The owner stopped cold email outreach ("not really doing anything") and set the aim: be popular enough that stores
ask us, and encourage the ones that do. Every Compare Empire site now has `/list-your-store` (shared
`ListYourStore.tsx` + the `ListStore` form in `ReportForms.tsx`), linked from the footer, `/contact` and the stores
page: what a store gets (free, no contract, never pays to rank), what we need (a readable shop, own currency,
established), and what happens next (checked within a few days, reply through the store's own contact details).
The request is filed as a `suggest-store` report with `issue: "owner"`; RiftCompare's daily reports triage puts
those first and asks for a reply within two days. No email is asked for (the reports branch is public); no pop-up,
no cold email. RiftCompare and OP Compare keep their `/stores/suggest` page (now the owner pitch) and redirect
`/list-your-store` to it.

## 2026-11-05: Amazon's own price on the sealed pages' Amazon row, from the Creators API

The owner's US Associates account was approved today and he asked for Amazon's API prices as price rows on every site.
In this engine (sealed products only; singles keep no Amazon row), two script-side steps and one reader:

- `scripts/amazon-asins.ts` runs in the daily refresh after the import (`refresh-prices.yml`), in every market with its
  own Amazon and our tag (US, UK, CA, AU, DE for the eurozone; Singapore has none). It searches Amazon for each sealed
  product with an in-stock store offer (most stores first, `AMAZON_SEARCH_BUDGET` a market a day) and keeps a result ONLY
  when the store matcher (`lib/import/match.ts` `matchSealed`) lands on that product: the rule that matches the stores
  matches Amazon, a wrong merge being worse than a missing price. ASINs and misses go in `data/amazon/asins-<MARKET>.json`
  (keyed by product id; ASINs may be stored; a miss is retried after 30 days) and ride the data commit;
  `status-<MARKET>.json` says what the last run did, and the ops monitor reads it ("Amazon ASIN finder": informational
  until access, a warning once a market's finder stops running).
- `scripts/fetch-amazon-prices.ts` runs first in every Vercel build, fetches today's prices for those ASINs (`getItems`,
  ten a call, one a second, `AMAZON_BUILD_CALLS` a market, 30 by default) into the git-ignored `data/amazon-live/`, and
  drops a price under 60% or over 160% of the product's in-stock store median. Prices are never committed: Amazon's
  licence lets a price be kept 24 hours and shown with its time.
- `lib/amazon-live.ts` `amazonCells` upgrades the card page's per-market Amazon searches to the item's own tagged page
  and, while under 24 hours old, its price; `PriceTable` shows it in the Amazon row (still third, under eBay and
  TCGplayer) with "as of <time> <market clock>" and the licence's disclaimer, and the browser hides the price after 24
  hours (`AmazonPrice.tsx`) because the page sits in the CDN for hours. The row stays an ad outside the store order:
  never ranked, never the cheapest, never in deals, movers, alerts, history, the feed, metadata or the quick view
  (`tests/amazon-api.test.ts` pins the reader to the card page and the client to the scripts). Both files are traced into
  the functions (`next.config.js`).

One credential serves every store: `AMAZON_CREATORS_AU_CLIENT_ID` / `_CLIENT_SECRET` / `_VERSION` as GitHub secrets and
Vercel Production variables (the same values on every site; `AMAZON_CREATORS_<MARKET>_*` would override for one store).
Access is per marketplace and opens by itself once that store's account has qualifying sales (about 10 in 30 days); a
refused store is skipped, so the feature costs nothing until then and switches on without a code change. Engine code, landed from
Lorcana Compare the same day.

## 2026-11-06 — Sealed only, on the Dex / MTG Compare engine's look

**Owner:** "why is ygocompare using so much of our costs? … I'm not seeing many people buy single Yu-Gi-Oh cards,
so there's actually no point having our website for singles … have YGOcompare just for sealed … we only have a
certain amount of eBay API … we can just cover more of that product … convert it to the same engine as dexcompare
and mtgcompare, and try to get as much of the coverage of the eBay API and affiliates." This reverses the
2026-11-03 entry ("Sealed-first, on this engine"), which kept every card page.

**Why it cost what it did.** Vercel charged this project A$4.59 in the week to 2 November (growth report), above
Gundam (A$2.42) and Lorcana (A$3.43) on the same engine, while singles earned A$1.53 of its A$39.93 (the rest was
eBay sales from the sealed pre-order rows). The code shows where it went:
- ~16,500 product URLs (15,129 single cards), each an ISR page (`revalidate = 86400`) with its own share image.
  Every daily release empties the ISR cache, so every URL a crawler reached was rendered and written again, and
  the share image with it. Gundam has a third as many URLs.
- Every server function shipped all of `data/`: ~49 MB, 7.8 MB of catalogue and 7.6 MB of summary parsed on each
  cold start, 29 MB of per-set price shards. Slow, memory-heavy renders on a long tail nobody bought from.
Vercel's own usage lines were not readable from this session; the share between ISR writes and function time is
inferred from the code, not measured.

**What.**
- **The engine's look** (Gundam Compare's port of 2026-11-04, applied here): the tokens, one-row header with the
  Browse menu, `<dialog>` phone menu, xl sidebar, engine tiles, quick view and price rows, the eBay + TCGplayer
  banner under the hero and the two side rails from 1864px. Product, set, sealed-type, game and pre-order pages are
  `force-dynamic` with a one-day Vercel CDN header (`CDN_PAGES`): no ISR write, nothing prerendered.
- **Out of the card-engine family:** `engine.json` and the drift/sync scripts are gone here, and lorcanacompare,
  cyberpunkcompare and bandaicompare drop `Specifxx/ygocompare` from theirs.
- **No single cards** (`SITE.sealedOnly`): the import keeps sealed products only, dropping cards after every slug
  is settled so no sealed slug changes (and `keepSlugs` keeps yesterday's slug per product id). `lib/data.ts`
  ignores any card still in a data file. Expect `data/public` to shrink from ~49 MB to a few MB on the first import.
- **No 404s.** Every card URL that existed today is frozen in `data/redirects/cards.json` by set; `/card/<slug>`
  still serves sealed products and gives a card slug a permanent redirect (Next's 308, which Google treats as a
  301) to its set's page, or `/sealed` when the set has no sealed product. `/cards`, `/cards/*` (rarity and
  attribute hubs), `/tools/rising`, `/tools/demand`, `/tools/best-basket`, `/tools/trade` and `/list` 301 from
  `next.config.js`, and so do the 17 guides that were card price tables (each set's "most valuable cards" post to
  that set, the rest to `/sealed`). The ops monitor checks that an old card URL still redirects.
- **Set pages** are the set's booster boxes and sealed ("<set> Booster Box & Sealed Prices"); a set with no sealed
  product 301s to `/sealed`. The home page leads with "Yu-Gi-Oh! Booster Box Prices", trending boxes and the newest
  set's sealed. The Price Duel duels sealed products.
- **Sitemap:** strong pages only. Home, the sealed hubs, the sets with sealed product, pre-orders, guides, the
  seasonal pages and each sealed product page that asks to be indexed (no pack inserts). About 1,600 URLs, down from about
  4,100 (2,200 of them cards from $20).
- **eBay:** the whole 2,200-call share of the app shared with Lorcana and Gundam goes to sealed product in all four
  eBay markets (`planSealedCoverage`): ~1,200 products × US, UK, Canada, Australia. US booster boxes, cases and new
  sets every 24 h, the rest every 48 h; other markets 48 h and 72 h; ~2,000 calls a day, the spare re-checking the
  most overdue. Before, 75% went to the US and Canada got none. The budget itself is unchanged.
- **Affiliates** were already wired and are kept: EPN campaign 5339155912 with `ygo-` customids, TCGplayer through
  Impact, Amazon (`ygocompare-20` / `-22` and the Creators API price row on sealed pages).

**Measure:** the growth report's YGO Compare cost and earnings for the weeks of 9 and 16 November against A$4.59
and A$39.93, and Search Console clicks (the 2026-11-25 review).

## 2026-11-06 — Awin: a store that accepts the family pays from the next build, with no step by hand (engine)

**Decision (owner: "check if we are making the most of Awin, and if it's not there, just do it"):** the family's Awin
account (Compare Empire, publisher 3144410) is read each morning by Compare Empire's `scripts/awin-sync.ts`, which
publishes the programmes that accepted us, with their tracked domains, in its public `data/awin/programmes.json`. Each
engine site copies it in its build (`scripts/fetch-awin.ts` → `src/lib/awin-programmes.json`; the committed copy is an
empty list). The `/go` redirect's `tagged()` sends a link to a joined advertiser's own domain through its Awin deep link
(`clickref=<site>-<sub>`); every other store keeps its utm-tagged link. Order and prices never change.

## 2026-11-06 — Side rails on every regular screen, scrolling through ten popular products

**Decision (owner: "I do not see those ads on the left and right side of the screen … it should appear on regular 16:9
screens … 16:10 even … scrollable … up to 10 products … popular products"):** the side rails now show from 1280px wide,
not 1864px. Below 1864px the shell gives up 160px a side for them (`globals.css`: `.max-w-shell` and `xl:max-w-shell` are
`min(1480px, 100vw - 320px)` from 1280px), so a 1280, 1366, 1440, 1536, 1600 or 1680px window gets a 136px rail on each
side, 12px from the window and from the page; from 1864px the shell is its full 1480px and the rails sit just outside it as
before. Each rail runs from under the header to the window's foot and its list scrolls through up to ten tiles, popular
first, instead of as many as the height fitted (at most six). A window too short for one whole tile shows none.

**Still true:** browser-only (mounted after a matchMedia check, nothing in the server HTML, so no SEO change), fixed (CLS
0; the shell rule is CSS, identical in the server HTML, so nothing moves when the rails mount), labelled Ad, rel
sponsored under their own placements, never a store, never Amazon.

**Cost:** the content column is narrower between 1280 and 1864px (960px at 1280). Pages already lay out at those
widths (a 1024px laptop gets the same), so nothing breaks; revisit if clicks per visit fall on laptops.

## 2026-11-06 — Store thumbs up and down, one tally shared by every site

**Decision (owner: "a little mini area where you can rate a shop … thumbs up a store or thumbs down a store … across all
the sites you can now see that these stores are trusted"):** every store row carries two tiny thumbs beside the store's
name (`src/components/StoreVote.tsx`, the same file on every Compare Empire site), with counts once a store has votes and
a green "Trusted" mark from 3 thumbs up and 80% of the votes. RiftCompare keeps the votes and serves one public tally
(`riftcompare.com/api/store-votes`, CDN six hours), keyed by the store's host without "www.", so a shop listed on several
sites shares its thumbs; this site stores nothing and fetches the tally in the browser only (no function, no build
step). One vote per browser per store, a few per network, marketplaces (eBay, Amazon, TCGplayer…) get none. Votes never
order prices, hide a store or decide the cheapest. RiftCompare's DECISIONS.md, 2026-11-06, has the rules; change the
component there first and copy it.

## 2026-11-06 — Buy links open the store's checkout

**Decision (owner: "for all the sites that we can, send them directly to the checkout page, with the item in the
basket"):** an in-stock Shopify store row opens that store's checkout with the priced item in the cart, through
Shopify's cart permalink (`/cart/<variant id>:1`), as RiftCompare (#340) and OP Compare (#99) do. The engine's Shopify
reader has always stored `?variant=<id>` on every offer URL, so no import change is needed: `goHref` adds `c=1` to an
in-stock store row's `/go` link whose URL names a variant, and `/go` → `tagged(…, { checkout: true })` returns the cart
link with the usual referral tags plus `utm_content=checkout`. Awin stores keep their tracked product link (Awin is
asked first); eBay, TCGplayer, Amazon, sold-out rows and non-Shopify stores keep product pages. `buy_click` carries
`link_type`. `lib/checkout-link.ts`, `tests/checkout-link.test.ts`. Revert by
dropping the `c` flag in `goHref`.

## 2026-11-06 — The phone dock: the side rails' ads on screens too narrow for them

Owner: "how can we have those [eBay and TCGplayer side rail ads] on mobile phone … like I have a Z Fold 7 … but also iPhones.
How do we get those ads to show on phones in the best way that doesn't interrupt user experience, but will also potentially
get a couple of clicks."

**Pattern:** below the rails' width, one bar along the foot of the screen (`AdDock.tsx`, fed by the rails' own tiles in
`SideAds.tsx`), the phone buy bar's size and rules: 64px plus the safe area, slides on transform only (CLS 0), never on the
first screen (only after 60% of a screen is scrolled), hidden while any other ad unit, the footer, a dialog, the menu or the
keyboard is in view, never on a page with the buy bar (product pages keep their own units), ✕ for the visit. On a phone it
shows one tile at a time with a View button, eBay and TCGplayer taking turns: the next tile peeks at the edge and swipes, and
each time the dock comes back it shows the next one (nothing animates on its own). From 640px (tablets) both sides at once.
Nothing is in the server HTML and nothing is requested until the visitor scrolls a third of a screen: no SEO change.
Placements `listings-dock` / `tcgplayer-strip-dock` (or the site's equivalents) so its clicks can be read on their own.

**Why this pattern (viewport simulation, Playwright, a local build):** Galaxy Z Fold cover screen (411×960, ~21:9), iPhone SE,
iPhone 16 (393×852), iPhone 16 Pro Max (440×956), iPad (820×1180); home, browse, a guide and a product page, stopping every
half screen. Without the dock an ad unit was in view at 8–20% of stops; with it 75–90% on the home page and guides, ~70% on
browse, 0% on product pages (by design). Never two units in a phone screen because of the dock, layout shift unchanged, the
bar is 7% of the Fold cover screen and 10% of an iPhone SE (Better Ads' "large sticky ad" line is 30%). Rejected: an extra
in-flow strip (the pages already have one unit per screen at most and in-flow ads are what the visitor already scrolls past),
a corner chip that opens a sheet (an overlay, and a tap before any product shows), a ticker under the header (covers the top
of the page, where searchers land). Split halves (eBay | TCGplayer) were tried on phones first: at 375px each title was cut to
a word, so phones show one at a time.

**Measure:** the dock's placements against the strips' in the ~11-10 / ~11-17 checks. If pages per visit drop on phones,
raise DOCK_ARM or drop the dock from that site first.

## 2026-11-06 — A cart list on every site

**Decision (owner: "I really like the cart feature … all of our websites"; built on RiftCompare first, TCGEmpire
#346):** every store price row gets an "Add to cart" button, and the header a cart with its count on every width.
`/cart` (static, noindexed, out of the sitemap) groups the lines by store with ONE "Check out at <store>" button per
store: Shopify's cart permalink `/cart/<variant>:<qty>,…`, which fills that store's cart and opens its checkout. The
list lives in the visitor's browser only (`localStorage` `ce_cart_v1`): no account, no database, no function. The page
re-checks each line's price and stock from the store's own `/products/<handle>.js` in the browser (Shopify serves it
with CORS open) and leaves a sold-out line out. A line is cartable only when the row's own buy link already is a cart
permalink (the single-click checkout links), so Awin and partner stores, and rows whose variant we don't know, stay
"manual" lines on their own tracked links; eBay, Amazon, TCGplayer and Cardmarket are never lines. Shared files, the
same in every site (port fixes by hand): `src/lib/cart-list.ts`, `src/components/cart/*` (`cart-config.ts` is the
one per-site file; styles imported once from the root layout), `tests/cart-list.test.ts`.

## 2026-11-06 — eBay and Amazon rows are full price rows, on top, outlined

**Decision (owner: "eBay prices and Amazon prices should function exactly like a normal store price row. So you can also
add to cart … if it's in stock … it just sits on the very top. And it has a different colored outline"):** the eBay row
is always the first row, with a green outline, and Amazon the second, with an amber one. Both carry everything a store
row has: the stock line, the store thumbs (one tally per eBay / Amazon domain, `ebay.com.au`, `amazon.com`…) and the
cart button. They are "manual" cart lines on their own tagged links (`src/lib/cart-list.ts`), never a Shopify checkout;
an Amazon line's price is dropped from the visitor's list after 24 hours (Amazon's licence), and the cart then says to
see today's price on Amazon. With no Amazon price the row reads "Also check on Amazon", a tagged link. Unchanged: neither
is counted as a store, "Best price", a deal, an alert price or the reference price; TCGplayer and Cardmarket stay
references (no thumbs, no cart line); no Amazon link in a pop-up.
Here the eBay and Amazon buttons also become the store rows' own `btn-soft` (they had `btn-ad` / `btn-amazon` since the 2026-11-04 port): the outline is what sets them apart now. `pinnedOrder` puts eBay first always (TCGplayer follows).

## 2026-11-06: Loose singles out of "sealed", pre-order set offers, eBay floor 60%

Underperformer review (owner: "fix everything"). TCGplayer files 122 single cards under sealed (oversized cards, field
centre tokens, promo Secret Rares); a product with a rarity or card stats is a single, so `sealedOnlyCatalog` drops it
and its old URL 301s to its set (or `/sealed`). A store listing in stock for a set still on pre-order is labelled
pre-order (tiles and rows), so a launch box never reads "in stock" before release. The eBay search floor rises from 50%
to 60% of the reference: a $29.99 listing on a $57.90 box was a wrong product. Tiles label the headline as "market".
The rarity guide lost its empty "Prices by rarity" heading (a sealed-only leftover), and `/cards/rarity/*` now 301s to it.

## 2026-11-06: The quick view carries the tagged Amazon link (owner)

Since 2026-11-02 the quick view showed no Amazon link (or, on KaeYoung and ScentCompare, an "Amazon" row that opened our
own product page), read as Amazon's ban on links in pop-ups. The owner noticed the quick view sends nobody to Amazon and
chose (2026-11-06) to put the product page's own tagged Amazon link there. Amazon's Participation Requirements, item
(o): "You will not post or serve any Special Links … within any pop-up or pop-under windows, transitional page ads, or
layer ads, except for pop-up windows in conjunction with your Site promoting Products closely associated with the
materials on your Site." A quick view the visitor opens for one product, showing that same product, fits the exception;
the owner accepted the remaining risk. The quick view shows the link only (the item's own page where the ASIN is known,
else the tagged search), never Amazon's price: that stays on the product page under the 24-hour licence. Uninvited
overlays (a phone ad dock, a corner card, an exit pop-up) still never carry Amazon, and an Amazon page is never framed
(item (n)).

## 2026-11-07 — Black Friday strip and Cyber Monday page (owner: "capture all of the Black Friday SEO")

Black Friday is 27 November 2026 and Cyber Monday 30 November. Three additions, every Compare site:

- **`/cyber-monday`**, its own URL for its own searches ("<game> cyber monday deals"), kept every year like
  `/black-friday`, listing the same real store deals. In the sitemap and footer; the two pages link each other.
- **The holiday strip**: one line under the header on every page, in the server HTML, linking `/black-friday`
  from 1 November to the Saturday after it, then `/cyber-monday` to the day after Cyber Monday, then nothing
  (`saleStrip` in `lib/black-friday.ts`, tested). The same link leads the nav while it shows. A link, never a
  pop-up (pop-up policy: no uninvited interruption on a visit's first page), never a countdown or "ends soon".
- **More on both pages, nothing taken away**: the URL, title and h1 of `/black-friday` are unchanged; below the
  existing rows come each other market's own store deals (its currency, never converted) and four visible
  questions (the dates, whether stores have sales, shipping, how often it updates). No FAQ rich-result markup:
  Google shows those only for government and health sites since 2023, so the text is what ranks.

## 2026-11-07: A case listing must be the case (from the card engine)

An eBay seller wrote to MTG Compare that a 120-pack sleeved case was a six-box case's "best price, 26% below the median"
(mtgcompare #94). The engine audit found the same shape here: an acrylic case for one box, a "Sealed W/ Case" box, a
"Half Case (6 boxes)", an "Open case of 4 … Illumineers Trove" and 48 sleeved packs, each filed as a Booster Box Case.
`wrongCase` (`lib/import/ebay.ts`, inside `listingMatches`, so the next import also purges stored offers without a call)
refuses on any case product: an item in or with a case, a half or open case, sleeved packs unless the product is
sleeved, a case of another product type, and, where `SITE.caseUnits` / `SITE.casePacks` give the count (Lorcana 4 boxes
/ 96 packs, Gundam and Yu-Gi-Oh! 12 boxes: the counts sellers and stores state), a
title whose stated counts are none of it. Only stated counts are read; no count configured means no opinion. The
eBay price never sets a deal or the headline price here (TCGplayer market does), so no outlier guard was needed.

## Black Friday indexing push (2026-11-07)

Owner: get every Black Friday page indexed. The sale pages (`/black-friday`, `/cyber-monday` and the other seasonal
pages) were in the sitemap but not in the daily IndexNow list, which sends only the hubs it names: they are named now.
A blog post, `<game>-black-friday-2026`, lists the newest sets' sealed product with today's prices (`{{sealed:SETID}}`
tokens, so the "prices to beat" stay live) and five checks for a real deal, and links to both pages; the pages link
back to every post whose title or keywords say Black Friday or Cyber Monday (`postsAbout`). No FAQ schema, no
countdown, no "was" price.

## 2026-11-08 — One Our sites page instead of footer cross-links

From the owner's Search Console audit of DexCompare: its only links from other sites were ~9,000 site-wide footer
links from our own sites, all to its home page, with the brand or a keyword as the anchor. They pass no authority,
and a network of same-owner sites linking each other from every page is the pattern Google's link-spam policy warns
about. CamCompare indexes well with more of them, so they are not what holds a site back, but they buy nothing.
DexCompare's footer went first (CompareEmpire #153); every other site now does the same: the footer links one
internal page, `/our-sites`, and that page links each other family site once, by its plain name, from
`FAMILY_SITES` (`lib/family-network.ts`, unchanged; `footerSisters` stays for the shared test). Every other footer
link, page URL and title is unchanged. Cross-traffic still comes from the price blocks on the deals and pre-order pages.

## 2026-11-08 — Christmas is one quiet line, not a costume

Owner: "some of the christmas themes on our websites are a bit too much - the theme must match the domain". The
2026-11-01 Christmas look (falling snow, a strand of lights, trees, presents, candy canes, stockings, a Santa hat on the
logo, candy-cane stripes and seasonal palette swaps) is gone, with its art in `public/xmas/`. The season keeps at most ONE
touch, drawn in the site's own colours: the gifts line in the hero (`ChristmasGifts`, `.xmas-pill`), a plain pill that inherits the hero's text colour, with no gift icon or red glow. (wording still `SITE.christmas`). It still starts and ends by itself (`lib/season.ts`, 1 November to
Boxing Day), and the tests pin that nothing else comes back. Black Friday and Cyber Monday (strip, pages, nav) are
unchanged. The same rule went to every sister site: the site's own identity first.
## 2026-11-08 — Full-width shell and a featured-product hero

Owner, 2026-11-08: KaeYoung and ScentCompare's hero ("feature some products on the hero … uses the full screen") on the Dex / MTG
engine family (DexCompare #154, MTG Compare #104), ported by hand:

- From 1280px the shell runs from the eBay rail's edge to the TCGplayer rail's (`.max-w-shell` margins of 136px, not a max-width:
  `100vw` counts a desktop scrollbar), the sidebar flush against the left rail; `.page` 1440px.
- The homepage hero is two columns from lg: the same eyebrow, h1, paragraph, search, region row and trending chips on the left (now
  left-aligned), the stat line as chips, and two featured booster boxes on the right (`components/home/HeroCards.tsx`: the sealed
  shelf's first two with a photo, `featuredSealed`, with TCGplayer's market price and the in-stock store count, as on the tiles).
  Nothing in the cards is a heading; URLs, titles and metadata unchanged. Seasonal decor unchanged.

## 2026-11-08 — The card share image is text only (Vercel cost cap)

Vercel's billing (owner's team, 2026-11-08) showed ISR writes as the biggest line on the team after Compare Empire's
CPU, and Observability put ~90% of this engine family's ISR write units on one route: `/card/[slug]/opengraph-image`.
Each image carried the card's art and came out at ~580 KB, and Vercel bills every cached copy by the 8 KB write unit
(~72 units per image, written again each day and after every deploy as crawlers fetch `og:image`). The image keeps
everything that makes it worth sharing (name, set and number, the US price gap or TCGplayer market) and drops the art:
flat colour and text render at ~49 KB, about a twelfth. `tests/share.test.ts` fails if `<img>` or `imageAt` comes back.
The page itself still shows the art; only the link thumbnail lost it.

## 2026-11-08 — The alert form asks, unticked, for a weekly price drops email

Owner, on the 2026-11-08 competitor scan: "implement all of this" (gap #5, a weekly email of the biggest price drops).
The shared `PriceAlertForm.tsx` (byte-identical on every sister site) gains one UNTICKED box, "Also email me this site's
biggest price drops once a week", sent as `weekly` beside the alert. RiftCompare's alert service does the rest
(TCGEmpire DECISIONS.md, "A weekly biggest-drops email for the sister sites"): it rides the same double opt-in, builds
one edition a week from this site's own `/alert-feed.json`, links only to this site's pages (no eBay or Amazon), and
every email has a one-click stop. This site still stores no address and holds no mail key, and nothing new pops up.

## 2026-11-08 — Store badges, free price data and My collection (competitor scan)

The owner approved the competitor scan's ideas (Collectr and PriceCharting keep people coming back with "what is my
collection worth"; Scryfall grew on free data credited with a link; price sites earn links from the stores they list).
- **Store badge.** `/list-your-store` ends with "Already listed? Add our badge": the site's plain-HTML "prices compared on"
  badge (an ordinary link: no iframe, script, image or tracking) and its code to copy. `ListYourStore.tsx` takes it as the
  optional `badge` prop and stays the same file in every site. Stores see it when they come to us; nobody is emailed about it
  (cold outreach stays stopped).
- **Free price data.** `/prices.json` (`lib/price-api.ts`): every product's cheapest in-stock price per market, in that
  market's currency, with an absolute link to its comparison; never eBay, never converted. Free for any use with a visible
  link back (the licence and an attribution snippet are in the file and on the widgets page). Built from the same numbers as
  `/alert-feed.json` and served as a static file: no function runs for it and only a release changes it. Open CORS.
- **My collection.** "I own this" on the card page (`VaultOwn`, in the visitor's market like the rest of the page) (`components/vault`, `lib/vault.ts`, the same files in every site)
  keeps a list in the browser only (`ce_vault_v1`: no account, no database, nothing sent to us). `/collection` (a static,
  noindex shell) values it from `/prices.json` in the market each item was added in, one total per market (never converted):
  worth today, the change since the items were added, the change since the last look (one total per market and day in
  `ce_vault_days_v1`), and a share line with the real totals (`utm_medium=collection`). Values are the price to buy it again
  at a store, and the page says so. Linked from the footer.
## 2026-11-08 — "Is this a good price?": paste a store link

Owner, 2026-11-08 (the competitor scan's gap #7, "implement all of this"), ported from MTG Compare (mtgcompare #106): a visitor
pastes a store's product link at `/tools/is-this-a-good-price` (`components/LinkChecker.tsx`, `lib/link-check.ts`)
and sees whether it is a good price.

- The browser asks `/api/check/<host>` for that store's listings: our own stored rows, only for a store in `SITE.stores`
  (anything else is a 404), force-dynamic and kept by the CDN for a day, never ISR, built from the committed price files (every shard read once per instance). It never fetches the pasted
  page. Each listed product comes with its cheapest and median in-stock STORE price in the store's market (eBay and TCGplayer never count).
- A link is keyed by host and path (`linkPath`: a Shopify product is `/products/<handle>` from any collection or market prefix); two
  products under one path need the `?variant=` to tell them apart, or there is no answer (a wrong product is worse than none).
- Verdict (`priceVerdict`): within 1% of the cheapest in stock is the best price; under the median fair; within 3% of it typical;
  above it "you can pay less", with the saving. A listing that was out of stock says so instead. eBay, Amazon, marketplaces, stores
  we don't read and unmatched pages fall back to a search from the link's words, each linking to its price table.
- Pasting a link into the header search opens the checker (`#link=` in the fragment, so the CDN keeps one copy of the page).


## 2026-11-08 — Foreign products found by their handle, and a title naming another set's code

Gundam Compare had a store's Japanese Stardust Trails box ("...-gd06-jpn", S$70) on the English box's page:
`isForeign` knew "jp" and "japanese" but not "JPN", and many stores say the language only in the URL handle. The same
matcher runs here, so the fix is ported (Gundam Compare DECISIONS.md, 2026-11-08).

- `isForeign` (`lib/import/match.ts`) also refuses JPN, JAP, CHN, KOR, Thai, Indonesian, "(kr)" and Japanese, Chinese or
  Korean script; the importer checks the listing's URL handle for the same words (`handleOf`). The handle is read for the
  language only, never the set: stores duplicate a listing and retitle it, leaving the old set in the handle.
- A sealed title that names a release code (letters + two digits the catalogue knows: "[GD05]", "FB-10", "MP23") must
  name the product's own set, or a set whose name the product's set carries. A store's typo loses a row rather than a
  guess putting it on the wrong page.
- ygocompare: replaying the stored rows, 9 German ("deutsch" handle) sealed rows from Card Cosmos stop matching, and 7 single cards that sat on a pack's page ("...-mp23-...", "...-op01-en004-...").


## 2026-11-09 — TokyoToys (UK) added for Yu-Gi-Oh!

TokyoToys (tokyotoys.com, Shopify, GBP, UK mainland delivery only; vetted for Cyberpunk Compare, see its DECISIONS.md) lists Yu-Gi-Oh! sealed through its `yu-gi-oh-tcg` collection (read by hand 2026-11-09, items in stock with tracked inventory). UK market only. Its titles carry a "RELEASE <date>:" prefix. Dex and MTG Compare already list it; One Piece, Pokemon (English) and Union Arena / Digimon / Fusion World sealed are not stocked, so those sites do not.


## 2026-11-09 — Navigation by product type and set (owner: "navigation is very, very important")

A Yu-Gi-Oh! sealed buyer picks a product type (booster box, structure deck, tin, collection) and then a set; the header listed Sealed
and Sets as plain links, so the type hubs and the newest sets were two clicks away and the sidebar was one flat "Prices" list.
Audit: `/mnt/project-files/nav-audit/ygo.json`.

- `lib/shop-nav.ts` builds one list from the hubs that already exist (`sealedHubs`, `sealedSets`): the header's Sealed (by product
  type) and Sets (newest first, then every set) dropdowns (`HeaderNav.tsx`, CSS-only, plain links in the server HTML, the panel sized to
  its columns), the sidebar's "Sealed by type" and "Sets" groups first, and the phone menu. "Browse" became "More".
- The header search says what it finds ("Search sealed or set code…") and now finds a product by its set code (`api/search`).
- Not done: edition (1st / Unlimited) and era hubs; the edition is only in the product name, not a field, and a hub from a name
  regex would be a guess. Existing URLs, titles, canonicals and JSON-LD unchanged; the footer's single /our-sites link stays.

## 2026-11-09: one mega-menu component for the header dropdowns (owner)

- Bill: navigation like the best modern sites, one shared pattern across the Dex / MTG engine family. `components/NavMenu.tsx` (the same
  file in DexCompare, MTG, Gundam, Wargame, YGO and Bandai; keep them identical) wraps every header dropdown: the panel is always in the
  server's HTML as plain links (closed it is only `invisible`, so crawlers read it and keyboards skip it), it opens on hover with intent
  (90 ms in, 200 ms grace out), a chevron button toggles it for touch and click, focus into the item opens it, ArrowDown/Up/Home/End move
  through the links, Escape closes and returns focus, focus leaving or a press outside closes it, one menu open at a time, a navigation
  closes it (`aria-expanded`, `aria-controls`, `aria-haspopup`). The label stays a real link.
- New: a Deals dropdown (the "Deals & stock" group, with Pre-orders and Stores, which left the row); "More" keeps the tools and guides and
  the xl-only "Guides" link went into it. Sealed and Sets dropdowns existed. The market picker already switches in place.
- No URL, title, canonical, h1 or JSON-LD changed; no read or page added; the phone menu and the sidebar are unchanged.
- Not done: removing the side panel (the menus do not yet cover its deep groups, and it carries the current-section state for the
  deep levels; revisit once the menus have been in use), a phone bottom sheet (the `<dialog>` menu stays), and the side rails and
  footer links, which are the owner's own decisions. Deals is a hover menu: nothing is added to the deploy cadence.

## 2026-11-10: eBay calls follow the visitors: every US product daily, Canada 400, the UK 300, Australia 277

**Why.** The 30 days to 11 Nov (`/mnt/project-files/strategy/ebay-site-region-split-2026-11-10.html`): the US had 77% of
visitors (681) and every eBay dollar (A$44.24) on 765 calls a day; Canada 58 visitors on 481, the UK 25 on 396, Australia
26 on 558 with no sale. Bill approved the recommended split the same day ("whatever you recommend"). The site's 2,200 a day
and the keyset are unchanged.

**What.** `planSealedCoverage`: every US sealed product (about 1,223) is searched every day, first and with no ceiling (a
pair checked 12 hours or more ago counts, so a run a little early still covers it). The other markets then take due pairs
up to a daily ceiling each (`SEALED_MARKET_CEILING`: Canada 400, UK 300, Australia 277 of a full 2,200, scaled to a
smaller budget), boxes and new sets every 48 h and the rest 72 h; market weights US 1, Canada 0.6, UK 0.5, Australia 0.3.
Calls a ceiling leaves unspent go to the most overdue remaining pairs. A dry run on today's catalogue and state plans US
1,223 / CA 400 / UK 300 / AU 277 for the next two runs. `tests/ebay-plan.test.ts` pins it; the methodology copy says
"every product daily in the US". Recheck about 24 Nov against the 30 days to 11 Nov.

## 2026-11-12: the front page features the pricier items (owner)

**Ask.** Bill: promote the more expensive items, so a sale earns more commission; the cheap ones should not be advertised on the
front page. For the TCG sites that means sealed: booster boxes and the like.

**What.** `SITE.featureMinCents` = 4000 ($40). The home page's sealed shelf (`featuredSealed`), today's top deals (`deals()`: the
reference price must clear it, not just 500), the pre-order boxes in the shelf's tabs and the newest set's grid carry only products at or
above it (TCGplayer market; `worthFeaturing` in `lib/data.ts`). Cheaper products keep their page, their set and hub listings, search,
alerts and the sitemap; only the front page's selection changed, so URLs, titles, metadata and JSON-LD structure are as before.
Starter Deck Display joins the shelf's fill types. A pre-order with no TCGplayer price yet is still shown. Store rows within a
product are still sorted by price, never by commission; the reference price is TCGplayer's market and eBay is never a deal.


**Why this floor.** From the day's data (TCGplayer market, sealed): booster boxes p25 $50.51, median $80.79; booster packs median $7.08; structure decks median $38.15; tins median $39.99. The floor keeps the real
earners and drops packs and the cheapest decks. Revisit with the click-to-sale numbers (which placements earn) in the Monday report.


## 2026-11-12: a tasteful festive layer on the Christmas season (owner)

Bill asked on 2026-11-08 to strip the over-the-top Christmas theme ("the theme must match the domain"), and on 2026-11-12 asked for it to be
more festive again. We chose tasteful accents, not a return of the costume.

**What.** Behind the existing season window (`data-season="christmas"`, 1 November to Boxing Day, the visitor's date, `?season=` preview) and
ONE off switch, `CHRISTMAS_FESTIVE_LAYER` in `src/lib/season.ts` (it sets `data-festive` on `<html>` and gates the card's markup): (1) a one-line
"Christmas gift guide" card on the home page, an inline SVG gift in `currentColor`, linking the existing `/blog/yu-gi-oh-gift-guide` post, in the site's own surface and
text colours with a cranberry 3px left border and a pine icon; it is a link in the server HTML, not a heading, so every title, meta, h1 and h2 is
unchanged; (2) a 3px two-tone hairline (cranberry then pine, flat, no stripes) at the very top of the page, drawn by `body::before` from CSS
alone, with lighter tones in the dark theme for contrast; (3) the same two colour tokens (`--xmas-red`, `--xmas-pine`) on the gifts pill's border and the
Black Friday strip's bottom border, no new elements. The blog gift guide is the one existing gift page.

**Still gone, and pinned.** No snow, lights, Santa hats, candy-cane stripes, palette swap, sparkles, animation, image, webfont, extra request,
pop-up, floating rail or layout shift; no client JavaScript. The test pins both the new pieces and the absence of `@keyframes`, snow, flake,
canvas and repeating gradients in the Christmas CSS.

**Taking it off.** Set `CHRISTMAS_FESTIVE_LAYER = false` after New Year, or let the window end on 26 December: the card, the hairline and the
accents all go together. Without the layer the quiet gifts pill of 8 November (linking /sealed) is what remains.


## 2026-11-12: the festive layer is released urgently (owner)

The owner said to deploy the festive layer urgently once every site had it, so this merge carries `[deploy] [urgent]` in its subject: one production build now, instead of waiting for the next release. No other change.

## 2026-11-12 — Amazon strip beside eBay and TCGplayer on the product page (owner)

The owner said most of his own spending is on Amazon and asked for Amazon links as visible as eBay's and TCGplayer's. The pinned Amazon price-table
row already existed (2026-11-06); what eBay and TCGplayer had and Amazon lacked was the photo strip. `CompactCardAds` now draws a third row, "amazon",
on the product page only, for US visitors, from products with a real ASIN in `data/amazon/asins-US.json` (`cardAds({ amazon: true })`), at least three
tiles. Tiles carry NO price ("View"): Amazon's licence. The link is the item's own tagged `/dp/` page, rel sponsored, through /go (`source=amazon`),
with the disclosure and Associate line. Plain text word, no Amazon logo or orange. Never in the quick view or the rails or the dock (the quick view
and rails call `cardAds` without the flag; `tests/card-ads.test.ts` pins it). Markets other than the US have no ASIN data yet, so they see no strip.

**Right side rail (owner, 2026-11-12: "just go ahead").** On a wide screen the right-hand rail shows the same Amazon tiles (no price, "View", tagged
/dp/ links, "Ad · Amazon Associate", plain "amazon" word) to US visitors when at least two products have an ASIN; every other visitor, and a site
without ASINs, keeps the TCGplayer rail. The phone dock never carries Amazon. The "All" link goes to the first tile's own page, never a category search.

## 2026-11-12 — Amazon only where Amazon carries the product (owner)

The owner: no Amazon links where Amazon doesn't sell the item (RiftCompare first). `amazonCarries` (lib/amazon-live.ts) gates the sealed page's and the quick
view's Amazon row: a real amazon.com ASIN, or else a mainstream retail type (booster box and pack, sleeved pack, starter, structure or other deck, tin,
collection, Illumineer's Trove). Cases, prerelease kits, displays, inserts and "Other" get no Amazon row.

## 2026-11-12 — A calmer price table (owner left the design to us; DexCompare's rule)

The owner found DexCompare's quick view too busy ("all the colored rows … a bit much") and left the redesign to us (CompareEmpire #196). The same
rows are here, so the same rule: a price table has ONE filled button, the best price's. The pinned rows' outlines of 2026-11-06 and 11-07 (eBay
green, Amazon amber, Fetch violet, the cheapest sky blue) are gone (`PIN_OUTLINE` keeps its keys and draws nothing); eBay's blue, Amazon's and
Fetch's filled buttons are the other rows' neutral button; the quick view's "See price history and details" is a ghost button. The cheapest row
keeps its tint and "Best price" badge. Rows keep their order, "Ad" / "Marketplace" tags and links; no URL, title, heading or text changed.
Measure outbound clicks per placement on 19 Nov against the week before.

## 2026-11-12: Only eBay and TCGplayer are paid placements

Owner: "we just want eBay and TCGplayer as the paid links at the top. That is why our revenue is declining." The Amazon row now
draws only with a real Creators API price (no "Also check on Amazon" search row), the Amazon side rail and photo strip added earlier
today are removed (the right rail is TCGplayer again), Fetch TCG (AU) is an ordinary store row ranked by price (no pin, no Ad or
Marketplace tag), and the pinned eBay and TCGplayer buttons are filled so they stand out. `tests/paid-rows.test.ts` pins it.

## 2026-11-13: urgent release

Owner asked for every site to be released now: the unpriced-Amazon fix, Fetch as an ordinary store row and the blue TCGplayer button had been merged without a deploy marker. One build, via this commit's subject.

## 2026-11-13: the side rails are off; the ads are the strips inside the page

Owner: visitors looked down, the side banners "don't look as good" and spoil the site's look, so the eBay and TCGplayer (or Amazon) rails come off every site and the page column gets the side space back. The ads that stay are the horizontal strips inside the page and, on small screens, the phone dock (after a scroll, never on a product page). The rail code stays behind one constant (`SIDE_RAILS = false` in the rail component, or `SITE.sideRails` on MotorCompare): nothing is rendered or fetched while it is false, and the CSS that narrowed the column for them is gone. Measured before the change (Vercel Web Analytics, unique visitors, Oct 30 to Nov 5 against Nov 6 to Nov 12, the rails having shipped Nov 6): DexCompare 4,200 to 4,972 with bounce 57% to 43%; RiftCompare 3,399 to 3,179 (its fall was Oct 29, a week before the rails); OP Compare 1,123 to 1,016. The measure to watch next is clicks per placement for the strips, not visitors. Never re-add rails, a floating banner or a gutter ad without the owner.
## 2026-11-13: Bots get the shop link untagged

A crawler that ignores robots.txt opened about 10,000 TCGplayer buy links on YGO, Gundam, Lorcana and Cyberpunk
Compare over 11–13 Nov (one or two per product, 8,183 sub-IDs, no sales), tripling the clicks Impact counted for us.
That costs no commission, but a flood of clicks that never buy is what gets a partner account reviewed. `/go` now
asks `looksLikeBot` (`src/lib/bot-click.ts`): no User-Agent, a crawler's or script's User-Agent, no Accept-Language
or no Sec-Fetch-Mode (every current browser sends it on a navigation) means a bot. A bot is still redirected to the
shop, just without our tracking, so no person is ever refused a link; at worst a very old browser goes untagged.
The rules may only mark more obvious bots, each with a test in `tests/bot-click.test.ts`.

## 2026-11-13: one native horizontal ad block inside the page, in place of the side rails and the strips

Owner: with the side rails off, replace them with ONE bigger, subtler horizontal ad that sits in the page content and looks like the
site: the site's own card, border and surface tokens, a small muted "Ad" pill, no loud colours, nothing floating, no side space.
`components/InlineAds.tsx` (picked by `lib/inline-ads.ts`) is that block: a full-column-width card of up to six larger tiles (172px,
a 154px photo, two title lines, the price and a plain "eBay · Buy It Now" or "TCGplayer · market" line), eBay and TCGplayer taking
turns with eBay first, scrolling sideways on a narrow column (`.scroller`). Only eBay and TCGplayer, never Amazon (owner, 2026-11-12);
the kit pages (`SITE.kits`) show their eBay kit tiles alone. Every link is rel sponsored through /go under `<page>-inline-ebay`,
`<page>-inline-tcg` and their `-all` twins (page: home, card, set, sealed, sealed-type, kit, kits, kit-grade), so the Monday digest
counts it apart from the old `home-ebay`, `side-ebay`, `-mini` and `kit-ebay-kit-strip` tags.

It is browser-only like the rails were: the server sends an empty box of the block's exact height (`INLINE_H`) and the tiles draw
after hydration, only when `inlineReady` finds three, judged on the baseline market so the server and the browser agree: no SEO
change and CLS 0. ONE per page, never in the hero or above a first product list, below the price table on card and kit pages, after
the grid on lists, never beside a buy button and never in the quick view (which keeps its small pair). The home banner (`LandingAds`),
the card page's small pair, the kit page's two strips and the rail code (`SideAds`: both rails, `rail-scroll`) are deleted; the phone
dock stays (`DockAds.tsx`, the rails' old file trimmed to it) and yields to the block. `tests/inline-ads.test.ts`,
`tests/card-ads.test.ts` and `tests/shell.test.ts` pin it. Measure clicks per `*-inline-*` placement against the old strips on 20 Nov.

## 2026-11-13: the minimal look: one navigation, a hero of words and a search, products first

Owner: "we're making things too complicated … get rid of the products on the hero … cull the features that we show and all the
display aesthetics … minimalistic, dynamic, aesthetic and smooth". A review of every page type, then this. DexCompare and MTG Compare
take the same look the same day; YGO Compare runs their engine's look on its own data, so it is that look ported by hand.

- **One navigation.** The desktop sidebar (`SideNav.tsx`, deleted) repeated the header's menus down the left of every page. The header
  is the site's only navigation: one row in the page's column with Sealed, Sets, Deals and More (each opens its menu), the search with
  the row's spare room, theme, market and cart. The row had six entries; the seasonal "Black Friday" entry and eBay's sponsored link
  are out of it. The sale still leads the Deals menu in its season and keeps its strip; the release on pre-order is a link in the
  Deals menu (`lib/preorder-nav.ts`, the `preorder` option of `navGroups`), and its strip shows only when no sale strip does, so a
  page has one line under the header, not two. The phone menu (a `<dialog>` in the server HTML at every width) is handed every group
  the sidebar listed, so no page lost a site link: compared link by link on 17 pages, the only links a page other than the home page
  lost are the two eBay ad links. The page is one centred column, 1200px (`max-w-page`; it was 1440px beside the sidebar).
- **The hero has no product** (`components/home/Hero.tsx`): the same h1, one line under it, the search, the market row, six ways in
  (the first three product types that exist, today booster boxes, tins and structure decks; then pre-orders, deals and all sets) and
  one line of facts, centred, on a ground of two CSS gradients and a dot grid. One pill at most: the Christmas gift guide in its
  season (the owner's 2026-11-12 line, reshaped by rules outside the shared `xmas-common` block), else the set on pre-order.
  `HeroCards` (two featured boxes), `HeroSparks` (a canvas), `CreatorsBubble`, the eyebrows, the six "Trending" chips and the stat
  chips are deleted, not hidden. The hero itself never clips, so the search's suggestions open over the tiles and the shelf under it.
- **The home page under the hero is five blocks.** ONE shelf, "Yu-Gi-Oh! booster boxes and sealed", whose lists sit behind tabs
  (`components/Tabs.tsx`: every panel is rendered by the server and stays in the HTML, a tab only chooses which shows, no request):
  eight booster boxes at their cheapest store in the visitor's market (`sealedHero()`; seven before, in a swipeable row), the sets on
  pre-order in one list, today's eight best deals (one per product), and the newest released set only when it adds a product the
  shelf does not already show. Then the latest four sets, the page's one ad block, the guides as a closed `<details>` with their
  `<h2>` in the summary (`components/Fold.tsx`), and the questions as rows. Where the rest went: "Today's top deals" and the newest
  set's own section are lists of the shelf (their headings are the lists' visually hidden `<h3>`s; "Latest sets" is the one new
  `<h2>`); the six trending boxes are on `/sealed/booster-box` with every other box; the sale links under the deals are the strip and
  the Deals menu; the reviews row is the footer's "Rate us"; the creators bubble's page stays in the More menu and the footer. The ad
  block moved from above the shelf to under the shelf and the sets.
- **List pages show products first.** `/sealed`: the h1, one line, the product types as chips with their counts, then each type's
  products. A type page: the other types are chips under the headline (they were a block under 330 products). A set page: the
  headline, the buy box (unchanged), the grid, the ad block, then its guides folded. Grids are five across on a desktop, the home
  shelf four.
- **The product card** (`ProductTile.tsx`, `globals.css` `.pc-*`) is the photo on its plate, the name, one stock line ("In stock · 12
  stores", "Pre-order", "Sold out") and the price ("market": TCGplayer's), with one badge on the photo only for a real saving. No
  frame, set line, stock pill, 7-day figure or "Compare N prices" cue. It is still one link with the same `data-qv*`, so the quick
  view and its buy rows are untouched; the home shelf's cards open it too now (they were plain links to the product page). The shelf
  sends only what a card draws: each product carried its store link, its eBay listing and a store count that nothing read.
- **The product page is untouched** apart from the missing sidebar: the price table first, the same pinned rows, no ad unit added or
  removed.
- **Ads: the trade-off.** A page keeps ONE in-page block under what the visitor came for (`InlineAds`, unchanged), the phone dock and
  the product page's and quick view's pinned rows. eBay's link in the header and the "Search eBay" button in the phone menu are gone
  (the `header-ebay` and `menu-ebay` placements): no ad in the navigation. The revenue check of 13 November: side rails and banners
  had 163 eBay clicks and no sale last week; the earnings come from the product page's and the quick view's rows, which did not
  change. Clicks per placement are rechecked on 19 November; if the navigation's links earned, one comes back.
- **Motion is CSS only** (`globals.css`, "Motion."): the hero's parts rise in turn on load (the h1 moves 10px but is never
  transparent, so the largest paint is not held back), sections rise as they scroll in only where the browser ties it to the scroll
  position (`animation-timeline: view()`, behind `@supports`), a changed tab and an opened fold fade in, cards lift on hover, the
  header takes its line once the page moves under it (`animation-timeline: scroll()`). Transforms and opacity only, nothing in the
  layout moves, all of it inside `prefers-reduced-motion: no-preference`. No animation library, no scroll listener, no observer. It
  replaces the 2026-11-03 scroll motion (`.sd`, transform only): a section may now fade as it rises, but only inside that
  `@supports`, so a browser or a crawler without scroll timelines only ever sees the finished page.
- **Found on the way, and fixed: most pages were wider than a phone's screen.** A visually hidden label inside a sideways scroller
  that is not positioned is not clipped by it and counts toward the page's width. On a 390px phone the layout was 962px wide on the
  home page, `/sealed`, a type page, a set page and a product page (every page that carries the ad block), so the page slid
  sideways. `:where(.scroller, .overflow-x-auto, .overflow-x-scroll) { position: relative }` in `globals.css`. `/movers` and
  `/price-report` were 674px wide for another reason: a grid's own column is as wide as its longest unbroken product name until it
  is told it may shrink (`grid-cols-1`). 40 pages measured after: 390px on every one, at load and after scrolling to the end.
- **Measured, old build against new, same data** (US market; phone 390px, desktop 1440px; stand-in photos, because the stores' image
  hosts are blocked where it was measured): the home page's height 6,125px → 5,137px on a phone and 4,324px → 3,933px on a desktop;
  its HTML 205,540 → 190,336 bytes, its links 147 → 111, its first-load JS 125 → 121 kB. Its elements went 816 → 840: the deals are
  photo cards now and the sets row is new, and this home page was never the long one. `/sealed`: 966,694 → 583,409 bytes, 3,675 →
  2,769 elements. The booster box page: 1,413,429 → 839,458 bytes, 5,253 → 3,920 elements; five cards across a 1200px column make
  it a little taller on a desktop (24,210px → 25,619px) and shorter on a phone (68,067px → 53,491px). A set page 544 → 433
  elements, the product page 722 → 616. Every other page is about 12 kB lighter (the sidebar).
- `tests/minimal-look.test.ts` pins the navigation, the hero (no product, no photo, no script), the shelf (every panel in the HTML),
  the fold, the home page's order and outline, one h1, valid JSON-LD, the card, the list pages' order, the motion rules and both
  width fixes; `tests/shell.test.ts` and `tests/shop-nav.test.ts` are updated for the new markup. No test was deleted or skipped.

URLs, titles, metadata, h1s and JSON-LD are unchanged (17 pages compared field by field against the build before). Released with
`[deploy] [urgent]` in the merge subject, as the owner asked.

## 2026-11-13: three older faults the checks found after the minimal look: the buy button, "+ I own this" and the "More" link

After the minimal look went out, every page type was run through Lighthouse's accessibility and SEO checks, the build before
against the build after. The redesign lost nothing: the home and list pages went 97 → 100 for accessibility and the product page
stayed at 94. What was left (the product page's 94, and the 92 every page read for SEO, before and after) was three faults older
than the redesign, fixed here.

- **The buy button could barely be read in the dark theme, which is the default.** `.btn-buy` wrote white on `--open`, and the dark
  theme makes `--open` a bright green (#4ace78): 2.02:1. The light theme's dark green hid it (5.71:1). The words are `text-surface`
  now, like `.pc-badge` on the same green: dark on the bright green (8.77:1), still white on the dark one. `tests/contrast.test.ts`
  measures every rule in `globals.css` that fills with a colour and writes on it (the buttons, the chips, the card's badge), from
  the tokens, in both themes, and asks 4.5:1 of each, so a new token value or a new button cannot bring it back. `.btn-buy` was the
  only one under it.
- **"+ I own this" drew with its words against its border.** `vault.css` wrote the button as `:where(.ce-vault-btn)`, which weighs
  nothing, and Tailwind's preflight styles a bare `<button>` (padding 0, the parent's size and weight) and a bare `<a>` (the
  parent's colour): one element out-weighs a `:where()`. The button had no padding, 16px and weight 400 where the file asks for
  14.4px, 14px and 700 (91.2px wide; 111.8px now), and "See my collection →" was the text's colour, not the accent. The two rules
  are written with their class now. `tests/vault.test.ts` reads the reset from `tailwindcss` itself and the elements from the
  components' markup, and fails on any `:where()` rule in the file that the reset beats. The file is the same one on DexCompare and
  MTG Compare (fixed the same day) and on Gundam, Bandai, Lorcana, Cyberpunk and SportsCardCompare (not touched here, and
  reported). `cart.css` is written the same way and is left alone: its add button is an icon, where the lost padding and size show
  nothing, and its class's weight would out-rank the `text-muted` the price table puts on it; "+ Add to cart" keeps the quiet
  12px the table gives it.
- **The header's "More" link said nothing to a crawler or a screen reader.** Lighthouse's SEO check ("Links do not have
  descriptive text") failed on every page. The label is still "More" to the eye; `HeaderNavItem.rest` ("tools and guides") follows
  it in `.sr-only`, so the link's text reads "More tools and guides". `tests/minimal-look.test.ts` renders the header and refuses
  any link whose whole text is one of the words Lighthouse lists.

Measured on a fresh build, on a phone: the product page 94 → 97 for accessibility and 92 → 100 for SEO; the home page and the
booster box page 100 for accessibility and 92 → 100 for SEO. What is left on the product page is the store thumbs
(`StoreVote.tsx`: 20×16px buttons, under the 24px the check asks for). That file is the same on every site and is the owner's
"very tiny area", so it is reported, not changed here. No deploy marker: this rides the next release.

## 2026-11-14: a polish pass: search that answers, a readable price chart, the 404, tap targets and dates (owner: "significantly better and friendlier")

The owner asked for the site to look better and feel friendlier, without adding anything. Every page type was opened at 390px and
1440px in both themes, measured (page width, tap targets, contrast) and compared before and after. Nothing was added to a page;
what changed is what was broken, cramped or robotic.

- **Search answers.** There is no search results page (the site is static), yet Enter sent the typed words to `/cards?q=`, a
  retired URL that 301s to `/sealed`: the whole sealed hub, unfiltered. And a search with no match showed nothing at all. Now Enter
  opens the highlighted product, or the only match; with several it marks the first, so a second Enter opens it; with none the
  panel says "Nothing matches …" and offers All sealed, Sets and Deals (pages that exist). Enter pressed before the suggestions
  arrive asks at once. In the header on a phone the suggestions were as narrow as the field (about 130px): the panel takes the
  screen's width under the header. A placeholder too long for the field ends in "…" (it was cut mid-word: "Search se").
- **The price chart can be read on a phone.** Its figures were drawn inside the SVG and shrank with it: about 5px tall at 390px.
  The drawing now stretches to a box of fixed height (no layout shift) with a line that keeps its width, and the highest and lowest
  price and the two dates are page text beside it ("26 Oct 2026"). The line takes the theme's up and down tokens (the fixed green
  read 2.6:1 on the light theme's white). The scale now runs from the lowest to the highest price in the window, level with the two
  figures; it used to pad by 5% of the price, so a small move drew as a flat line in the middle of the box.
- **The 404 page** said "Search for the card instead" on a site with no cards, and offered one link. It says what happened, keeps
  the search and offers Home, All sealed, Sets and Deals. Its h1 is unchanged.
- **The product photo sits on the site's plate** on the product page, like every product card: a reserved square (the bare image
  was laid out as a 400×560 card and jumped to the photo's own shape when it loaded) and white behind a white-backed photo in the
  dark theme. Same `alt`, same image URL.
- **The region buttons above the price table fit one row on a phone** (six equal buttons, 36px tall; "SG" used to drop to a row of
  its own, in the quick view too). The table's empty state says what to do: "No store in the United States lists this right now.
  Pick another region above to see its prices."
- **`/sets` on a phone:** the table was wider than its box and cut its last column off; dates broke across two lines
  ("2026-12-/04"). The booster box count shows from `sm` up, dates read "4 Dec 2026" and do not wrap, numbers are tabular. The set
  page's eyebrow and the guides' dates read as dates too ("Released 13 November 2026", "7 Nov 2026"). Visible text only: every
  `datePublished` and JSON-LD date is the ISO string it was.
- **Tap targets of 40px** where they were 16 to 30px: "All sets →" and "All 330 →" beside a section title, the set page's older
  and newer set, the share button on a phone, "Report a wrong price", "Email me when the price drops", the set names in `/sets`,
  the product names in `/movers`.
- **Small things.** The focus ring no longer sets a 6px radius (a round button or a chip changed shape when the keyboard reached
  it). The card's stock line is 12px (11px). A latest-set tile's price line fits without cutting "Booster Box" to "Booster …" on a
  desktop. "in United States" reads "in the United States" in the shelf's line. "1 listings matched" is "1 listing matched". A chip,
  a way in and a set tile give a little when pressed (transform only, off for reduced motion).

**Not touched, on purpose.** No paid link, ad block, pinned eBay, TCGplayer or Amazon row, buy button, affiliate tag or placement
name was added, removed, moved, restyled or reworded: the `/go` links of eleven pages are byte-for-byte the same before and after,
so the 19 November clicks-per-placement recheck is unaffected. No URL, redirect, title, meta description, canonical, robots, Open
Graph tag, JSON-LD, h1 or h2 changed (the same eleven pages compared field by field against a build of `main`). No new font,
library, colour, block or section; no `revalidate` or caching change. Two faults sit inside paid rows and are left for the owner:
the "Best price" badge breaks over two lines in the price table on a phone, and the set page's buy box cuts every product name to
one line, so its three rows can read alike ("Magnificent Maestr…"). The store thumbs (20×16px) are still his "very tiny area".
`tests/polish.test.ts` pins the search, the chart, the focus ring, the 404 and the date and market wording. No deploy marker: this
rides the next release.

## 2026-11-14: every page after the home page, in the home page's voice (owner: "make all the other pages more aesthetic as well")

The home page set the look on 13 November; the pages behind it still spoke in three or four older voices (a heavy black h1 here, a
bold one there, bulleted walls of underlined links, a guide set 95 characters wide). Each page type was opened at 390px and 1440px
in both themes, before and after (screenshots in the project files, `redesign/2026-11-14-polish/ygo/r2-*`). Nothing was added to a
page: no block, promo, badge or colour.

- **One page head everywhere** (`PageHead` in `components/Section.tsx`, `.page-h1`, `.page-sub` in `globals.css`): the h1 the list
  pages already used (display face, bold, tight, 3xl to 5xl), one muted line under it, an optional small line above. Twenty pages
  that wrote `font-black` h1s of their own (sets, movers, tools, deal finder, pre-orders, holiday pages, games, kits, creators,
  cart, collection…) use it; the static pages (about, stores, terms, privacy, contact, methodology…) get it through `StaticPage`.
  The h1 text of every page is unchanged.
- **Reading pages are set as articles** (`.prose-site`): a 68-character measure (it was the 768px column, ~95 characters on a
  desktop), body text in ink a step softer than headings (was the muted grey), a heading scale with room above, quiet list
  markers, links underlined in a faint brand line, and any table in a post scrolls in its own box instead of widening the page.
  A post's date is the small line above its title; its FAQ opens row by row like the home page's (the questions are still h3s,
  the answers still in the HTML, the FAQPage JSON-LD unchanged); "More guides" and "Free price tools" are plain rows of 40px
  links.
- **Guides index**: a quiet list (date, title, one line) instead of a stack of cards where one in eight had a picture; the post's
  picture shows beside it from `sm` up. Same links.
- **Stores** (`/stores`): eighteen phone screens of underlined links are now one row per market with its store count, each
  opening (a native `<details>`, the market name still its h2) to the stores in columns, the name first and "N listings matched"
  in quiet words after it. Every store, link and count is still in the server HTML. The suggest button is the brand button, not
  the money green.
- **Product page**: on a 390px phone the price table was 28px wider than its box and cut every "View deal" and "Buy now" button
  short. A store name may now wrap anywhere and the price and button cells give up a little padding on a phone; the buttons'
  words, colours, order and links are exactly as they were. A product with no TCGplayer price no longer shows a lone dash in 30px
  type and "7d — · 30d —" in green: it says "No TCGplayer market price yet", hides the change line until there is one, and says
  "No in-stock listings right now" for "0 in-stock listings worldwide".
- **Deal finder**: on a phone the table cut the price column off. The store and market price move under the product name below
  `sm` (their columns show from `sm`), the filters are the site's 40px fields, and an empty filter says what to try. The "Buy"
  links are unchanged.
- **Pre-orders, sets, movers**: the pre-order tiles' brand-coloured eyebrows are the neutral eyebrow (calm palette), their photo
  sits on the site's plate, and they lift on hover like the home tiles; their FAQ opens row by row. `/sets` sits in the site's
  card with a row hover. `/movers` says what it lists under its h1 ("Products worth $3 or more", it said "Cards" on a sealed-only
  site).

**Not touched, on purpose.** No paid link, ad block, pinned eBay, TCGplayer or Amazon row, buy button, affiliate tag or placement
name was added, removed, moved, reordered or reworded: on fourteen sampled URLs the server HTML's sponsored links (36 on a busy
product page, 54 on the deal finder) are the same hrefs with the same words in the same order, so the 19 November
clicks-per-placement recheck is unaffected. No URL, redirect, title, meta description, canonical, robots, Open Graph tag, JSON-LD
or h1 changed and no h2 was lost, on the same fourteen pages compared field by field against a build of `main`; their internal
links are the same set. No new font, library, colour or client script; no `revalidate` or caching change. No deploy marker: this
rides the next release.

## 2026-11-17: URL freeze, and two sides of the network, one footer link

Owner, from the Grok growth report (items 5 and 9): stop the sitewide cross-links between the sites, and freeze URLs.
The network now has two sides (`TCG_SIDE`, `sameSide`, `isTcgSide` in `src/lib/family-network.ts`, the same file in every repo): the
card-game and wargame sites on one, perfume, K-beauty, car parts, cameras, figures, sports cards and tech on the other. `clusterSisters`
and `footerSisters` return same-side sites only, so deal and pre-order tiles, the data jobs' copied feeds and the `/our-sites` (or
`/network`) list never cross. The footer keeps its single link to `/our-sites`; the "Every Compare Empire site" link to
compareempire.com is gone from the card sites. SportsCardCompare is on the other side from the card sites (its search results no
longer offer their searches). Where this repo had a repeated block of sister links (a blog "Also from us" aside, "Compare other TCGs"
on every card page, non-card sisters in `SITE.sisterSites`) it is removed. A contextual link from a guide to another game stays.
DexCompare's links read dexcompare.io (the old host is still accepted in a feed until Dex republishes). Not changed: price alerts,
`alert-feed.json`, the family feeds and the sister data reads: they are data, not links. Also a "URL freeze" rule in CLAUDE.md:
no mass path change without a redirect map, agents never flip hosts, no pop-unders or surprise navigation (this repo had none).

## 2026-11-14: The price rows' cart button says "Add to cart"

The owner, opening the price rows: "there needs to be an add to cart button ... right now, it just sends it to the site". The
cart button was already on every store row, but as a bare grey cart icon on a computer (lost on the tinted best-price row) and
as small coloured text on a phone, so it read as decoration. `CartAddButton` now carries its words by default ("Add to cart",
"In cart" once added; "Add" beside the icon below 640px where a row has no room), with a firmer neutral border, and the phone's
text button (`inline`) is drawn as a bordered button (`cart.css`). Neutral, never a new colour: the buy button stays the one
filled action and the calm three-colour rule holds. Nothing else moved: which rows can be added (open store rows, eBay and
Amazon with a live price; never a marketplace or a search row), the line's buy link and its affiliate tag, the row order, the
buy button and every placement are unchanged. A caller can still ask for the bare icon (`label={false}`).

## 2026-11-14: eBay and Amazon are never the cheapest

A product page on a sister engine showed an eBay row badged "Best price" and named eBay in its "Cheapest in" box:
`priceRows` took the first in-stock row whatever its source, and `summarize` kept eBay as a market's cheapest (so list
tiles and the quick buy could lead with an eBay price). Both now skip eBay and Amazon (`neverCheapest` in
`src/lib/price-rows.ts`); eBay keeps its pinned row and its own ad list (`e`), and a paid alternative is never cheaper
than the cheapest. `tests/never-cheapest.test.ts` pins it. The summary is rebuilt by the next import.

## 2026-11-14: Review of the day's design pass: guide tables show their prices on a phone, every tool page's head matches

An independent check of #156 and #157 against a build of the commit before them (b3bc2f1), 16 page types at 390 and 1440 px
in both themes plus 28 URLs for screenshots, found one fault and one half-finished corner. Both fixed here, nothing else.

- **Guides (posts and any reading page with a table).** #157 set `.prose-site` tables `whitespace-nowrap` on phones so they
  scrolled in their own box. On the Black Friday guide the product names alone filled the screen: the TCGplayer and cheapest
  store columns, the figures the post exists for, were off to the right behind a sideways scroll. The cells wrap again on
  phones; the table keeps its own scroll box as a guard for a cell that cannot wrap, and every post measured at 390 px has no
  sideways scroll, in the page or in its tables.
- **Tool and utility page heads.** The tools index, "Is this a good price?", the selling fee calculator, the Price Duel, cart
  and collection had the shared `page-h1` but their line under it was still the old `mt-2 text-muted` (cart and collection a
  14px line at 75% opacity). They now use `page-sub`, the one quiet line every other page head has. Words unchanged.

Checked and left as they were: the server HTML of 29 URLs (title, meta description, canonical, robots, Open Graph, JSON-LD,
h1 identical; no h2 lost; internal links the same set; sponsored links the same hrefs, words and order, 36 on a busy product
page, 54 on the deal finder, 3 on a set page); every one of the 1,581 sitemap URLs answers 200 with a self canonical and no
noindex; unknown URLs answer 404; robots.txt blocks only `/api/`, `/go` and query strings. No paid link, ad block, pinned row,
buy button, affiliate tag, placement, URL or metadata changed, so the 19 November clicks-per-placement recheck is unaffected.
No deploy marker: this rides the next release.

## 2026-11-14: the one ad block moves up under the shelf

Owner: eBay clicks dropped right after the minimal redesign and he asked for eBay ads back on the home page. The home pages' one native ad block (eBay and TCGplayer, labelled Ad) had been pushed to the very bottom, under the sets. It now sits directly under the product shelf. Still one block a page, still browser-only with its height reserved, no pop-up, no rail, quick view untouched, same placements and customid tags. Click numbers by placement were not readable from the build container; the 19 November recheck stands.

## 2026-11-16: Black Friday and Cyber Monday pages as deal cards, grouped by game

Ported from TCG Prices (its DECISIONS entry of the same date): hero with the real Black Friday and Cyber Monday dates, jump chips,
the six biggest savings under TCGplayer, a section per game and each other market, every deal a card with the saving badge, View deal
and a labelled Add to cart. Stores only, no "was" price, no deadline or urgency copy, no pop-up. URLs, titles, h1 and FAQ unchanged.

## 2026-11-17: TCGplayer Cyber Weekend note on the deal pages

TCGplayer's Impact email (17 Nov) announced Cyber Weekend 2026: 9AM New York time 28 Nov to 11PM 1 Dec, 10% store credit on all
products (subscribers 13%+). The deal pages carry one text line under the hero from 20 Nov, "on now" from the start, gone after
the end (`lib/cyber-weekend.ts`, read in the browser so a CDN-held page switches off on time). Text only: no banner, no link of its
own, no pop-up, never in a price row or a ranking. Update the two instants next year.

## 2026-11-17: booster packs on the home shelf

Owner: the front page "feels like it's just the booster boxes". The home shelf gains a "Booster packs" tab (`heroPacks()` in `lib/sealed-hero.ts`): the newest released sets first, at most two packs a set, up to eight, each at its own cheapest-store price. A pack no store sells is left out and no box price is divided into a pack price. Homepage only; sealed pages, URLs and metadata are unchanged.

## 2026-11-17: TCGplayer data notice in the footer

Grok growth report (2026-11-17), item 8 ("plain not-affiliated footer lines"), and the image-licence report (`/mnt/project-files/seo/grok-2026-11-17/image-licence-report.md`, item 11): TCGplayer's API terms ask for the notice "This product uses TCGplayer data but is not endorsed or certified by TCGplayer.", and no footer carried it. It is now one plain line in the footer, beside the existing not-affiliated lines (which are unchanged). Nothing else changed: no price, link, order or cache rule.

## 2026-11-17: /go treats a request that did not come from our own page as a bot

Impact showed 700 to 800 TCGplayer clicks a day across the TCG sites; Vercel's browser-side buy clicks showed about 165 a day. `lib/bot-click.ts` already sent a crawler on untagged
by User-Agent, Accept-Language and Sec-Fetch-Mode; DexCompare found on 15 November that a crawler with a whole browser's headers passes those (2,835 go_clicks on a day with 632
visitors). The same rule is now here: a Sec-Fetch-Site other than same-origin or same-site (a /go URL opened directly is "none", one followed from elsewhere "cross-site") is a bot;
an absent header is left alone. A bot is still sent on, untagged, and nothing is logged. A bot clicking in a real browser on our page still passes; that needs a Vercel Firewall rate limit.
## 2026-11-17: Quick view: price history at the very bottom, at most 10 rows (owner)

Owner, 2026-11-17: the price-history chart at the top of the quick view is "not even that valuable". It now sits at the very bottom of the panel, below the rows and the ad pair, and the quick view lists at most 10 rows (`maxRows`): the pinned eBay and TCGplayer rows first, then the cheapest others, with "N more listings on the full page" (the page and "See price history and details" still show everything). The Cheapest price box and the Add to cart buttons are unchanged. Paid rows, their order and wording are untouched in every A/B arm (Dex and MTG tests, 20 Nov to 3 Dec).

## 2026-11-17: single cards no longer sit on sealed pages as store prices

Site loop finding. The summary held 92 store offers from `kind: "singles"` stores, most of them cards: "Axe of Fools (V.1 - Common)" at US$0.02 on the Battle Pack 2 page, a "Portable Battery Pack: Light of Destruction" at US$0.60 beside a US$132 first-edition pack, a Kaiba Evolution deck card at US$0.18. They could be a page's cheapest store price. Two holes: a set or pack name in a card's title passes `looksSealed`, and the price band (quarter to four times TCGplayer) was skipped when the product's TCGplayer `market` is null in every printing (1st Edition packs with listings only).
The import now drops a matched sealed listing whose title or URL slug carries a rarity or card code or "V.n" (`looksLikeCard`), and, from a singles store, one with more than one word the product's name lacks (`strangerWords`). The band falls back to TCGplayer's low when there is no market. Rules only refuse; no URL, price row order or paid link changes. Pinned in `tests/match.test.ts`. The summary is rebuilt by the next daily import; no deploy marker.

## 2026-11-17: Fiverr first-time-shopper review of DexCompare, applied here (owner)

The owner bought a professional first-time-shopper QA review of DexCompare and asked for every finding that generalises to reach every site.
Applied here (the full reasoning is in DexCompare's DECISIONS.md, same date):

- **Cart hand-off:** the cart drawer opens with "You pay each store on its own site. We never take payment." (normal-size text, first thing in the
  drawer); "Total before postage" became "Estimated total (before postage)"; the add button's tooltip says you pay at the store. The label stays
  "Add to cart" (owner, 2026-11-14: a literal "Add to cart" on every row).
- **The quick view sets the tab title and description while it is open** and restores them on close (the tab used to keep the list's title).
- **A total beside the shipping figure** on a row that charges postage ("+ $X shipping · ≈ $Y total").
- **The pinned eBay row's button is the ink `btn-ad`,** the filled orange/primary button is a store's (the cheapest store's "Buy now").
- Already true here, no change: an eBay or Amazon row is never "the cheapest" or "Best price" (`neverCheapest`), so the table never contradicts its own headline.

## 2026-11-18: The return nudge, a targeted prompt for a visitor who has clicked a store (owner)

Earnings fell and the owner asked for "targeted ads … in very subtle ways". The leak: about 70% of buy clicks go to stores that pay nothing, and
Amazon clicks fell to near zero on 13 Nov. The one targeted placement shipped (the owner asked for it explicitly; it applies the rule "no pop-ups
for new visitors" by needing a store click first): after a click on a STORE row, when the visitor comes back to the tab (away 4 s or more, within
30 minutes), a small dismissible card says "Back from <store>?" with the same product's eBay and TCGplayer links already on the page, labelled Ad,
rel sponsored, `from=<placement>_nudge`. Once a session, 20 s or ✕ or Esc, never Amazon, never a price or "best", yields to the rating card.
**Measured, not assumed:** half the visitors are the control arm (localStorage `rn-arm`). `nudge_eligible` fires for both arms; `nudge_shown` and
`nudge_click` for "on"; every `buy_click` carries `nudge_arm`. Lift = paid (eBay or TCGplayer) buy clicks per `nudge_eligible`, on against off, plus
the placement's own clicks (`from` ends `_nudge`). Rollback: remove `<ReturnNudge />` from the root layout. `lib/return-nudge.ts`,
`components/ReturnNudge.tsx`, `tests/return-nudge.test.ts`.

## 2026-11-18: cart checkout opens every store or none (owner)

Checkout (`openAll`, `src/lib/cart-checkout.ts`) opens one blank tab per store inside the click, and only when every one opens does it send each to its store's own tagged link. If the browser refuses any, it closes the ones that opened, visits nothing, and the drawer shows the allow-pop-ups steps and a "Try again" button. Before, the first store opened and the rest were refused, which left the visitor with one tab. Chrome 157 on dexcompare.io and on url-opener.com (the owner's model, which does the same close-and-ask) both give one tab until pop-ups are allowed for the site; with them allowed, all open. No browser API grants that permission from a click, so the steps stay.

## 2026-11-18: Search and sort the movers by % gain or loss (visitor feedback, RiftCompare)

A RiftCompare visitor asked to "search and sort index by % of gain or loss (better than just toggling the gainers or losers button)". `/movers`
now opens with one list (`MoversTable.tsx`) of every product in its four lists, merged per product with both its 7-day and 30-day change: a
search box, a "Sort by" menu (biggest % move either way, biggest gain, biggest loss, price, name), a 7/30-day switch and a Risers/Fallers
toggle. It reads the rows the page already ranks (`movers()`), so no new data or fetch; every % is the product's own TCGplayer market change.
The four lists stay below it. It hides itself until there are two movers.

## 2026-11-18: Home pages rank items by demand (owner: "the most popular items should be on the homepage in that order")

The owner wants every site's home page to lead with the items most likely to earn a click, revenue and a purchase. Each home list
(shelf, grid, picks, deals, pre-orders, popular cards) is now ordered by `src/lib/home-rank.ts`, the same pure file in every repo:

- **Demand**, real numbers only: each item's product page views and buy clicks, last 28 days plus the last 7 again (recent counts
  twice), from Vercel Web Analytics through RiftCompare's public `/api/demand/<site>` (`src/lib/analytics/item-demand.ts` there; top
  100 product pages a window, `buy_product` events by product where a site sends them). A buy click weighs 20 views. Log scale, so
  one runaway item cannot take the list.
- **Value**, from the item's own facts: in stock and at how many stores, a paid row with a price, the price (commission is a share of
  it, on a soft curve), a release in the last 30/90 days or an open pre-order, a price under its usual.
- `score = value × (1 + log(1 + views + 20 × clicks))`.
- **Safe fallback:** under 30 views and clicks across a list, demand is ignored and value alone decides; equal scores keep the list's
  old order. `NEXT_PUBLIC_HOME_RANK=off` (Vercel variable) turns it off without a code change.
- **No feedback loop:** the 4th slot, and every 8th after, goes to the best-valued item with no demand yet, so a new item is seen
  before it can be clicked; the 7-day weight lets a leader fall when it stops being clicked.
- **Data path, no database:** the daily data job runs `scripts/pull-demand.sh <site> <file>`, which commits the demand file to
  `main` with no deploy marker (it rides the release). That file's git history is the log of what the ranking saw each day.
- Heroes stay words, search and ways in (owner, 2026-11-13): the ranking orders the lists, it adds no product to a hero.
- Measure: buy clicks per visitor sitewide and on home pages, the week before (11-18 Nov) against the two weeks after the release;
  a demand file under 30 views for a list means that list ran on the fallback and is read apart.

Here: the home page lists (featured shelf, packs, pre-order rows, the newest set's row, deals) are ranked; `data/demand.json` is written into the daily data commit by `refresh-prices.yml`.
## 2026-11-18: The phone bottom nav, ported from TCG Prices (owner: "happy to have that nav bar on all our sites")

The owner tried TCG Prices' bottom bar (`?bn=1`) on his phone, asked for the lag gone (done there: opaque, transform only, no layout
reads while scrolling) and for it on every site. `components/BottomNav.tsx` is that file, made to stand alone so the same bytes run on
YGO, Gundam, Bandai, Lorcana and Cyberpunk Compare: its own icons and its own "current tab" rule (`navActive`), no site helpers.

- Tabs: Home, Search, Deals (`/tools/deal-finder`, current on `/movers` and `/preorders` too), Cart (opens the cart drawer), Menu
  (clicks `button[aria-controls='site-menu']`; Lorcana and Cyberpunk's menu button gained that and the dialog its id). These sites have
  no search page, so Search puts the cursor in the header's own search box, and the bar steps aside for the keyboard.
- Placement is TCG Prices' and Rift's lesson: `fixed` to the foot plus `env(safe-area-inset-bottom)`, moved by `transform`, never a
  measured address-bar height (`tests/bottom-nav.test.ts`). Hidden on scroll down, zoomed, typing, any open dialog, a buy-bar page, or
  over an Add to cart button; the ad dock yields to it (`html[data-bottomnav]`).
- `SITE.bottomNav`: shipped "optin" (`?bn=1`) with a release of its own, then "on" for every phone visitor in the next daily release; "off" is the rollback and ignores `?bn=1` (`?bn=0` hides it for one visitor).
- Measured before merging, on a local production build: iPhone SE, Pixel 7, Z Fold cover and iPhone 15 Pro Max, 64 checks a site
  (shows at the top flush to the screen's edge, hides on scroll down, back on the first flick up, every tab works, never over an Add to
  cart on a product page swept top to bottom and back, no layout shift, hidden while pinch-zoomed, never on a desktop): all pass. At 4x
  CPU throttle, no frame over 33 ms with or without the bar.

## 2026-11-18 — Accounts on YGO Compare (one network account)

Owner (18 Nov): expand accounts beyond RiftCompare and OP Compare, team decides. YGO Compare plugs into RiftCompare's sister account
service like DexCompare, MTG Compare and TCG Prices: `/account` (emailed sign-in link; Google once its own client id is set),
`/watches` (every price alert set with that email, any device, with a stop button), `/premium` (RiftCompare Premium: no banner
ads, 200 alerts). A quiet account icon in the header from sm up and "Sign in / My watches" in the phone menu; no pop-up, no corner
card, no back-in-stock button yet. Members' banner ads (`data-ad="inline"`) hide under `data-adfree`; price tables are untouched.
The browser keeps one token (`ygo_premium_v1`); no page reads a cookie or header. Sign-ups: RiftCompare admin Accounts › YGO Compare.

## 2026-11-18: llms.txt points AI agents at the free price file

`/prices.json` already existed, but nothing an agent reads said so. `llms.txt` now has a "Free price data and citing" block: the file, that it is free and open to every origin, the date to quote and a suggested credit line. No new route, no spend.
## 2026-11-18: Feedback asks: "Was this page useful?" in the footer, a /feedback page, counted by the daily triage (owner)

The owner: "We need more feedback so can we find a way to get more". One RiftCompare visitor's note (sort the movers by %
gain or loss) became a feature the same day, but across the network three weeks brought about 58 star ratings and fewer than
ten written notes. Rift's own record also holds "too many popups asking for my opinion", so every ask here is inline.

- `components/FeedbackAsk.tsx` (the same file on every site): one line at the top of the footer, "Was this page useful?
  Yes / No". The tap is sent at once (a vote alone counts); only then does an optional "What would make it better?" box
  open. Never a pop-up, nothing fixed or floating, hidden for the rest of the visit on a page already answered, and in no
  quick view (the Dex / MTG quick-view A/B, 20 Nov to 3 Dec, is untouched).
- `/feedback`: the full form (an idea, something wrong, something missing) and "You asked, we built it", the changes
  visitors' notes have led to; add a line there when a note leads to a change. noindex, linked from the footer and the menu.
- Both post to `/api/report` as kind `feedback` (`lib/reports-github.ts`). A note is an inbox file like any report; a bare
  vote is `votes/<site>/<day>/<time>-up|down-<rand>.json`, counted from its file name by RiftCompare's daily *Reports
  triage*, which now prints a 7-day feedback table per site and flags every note for a look. No email address is asked
  for or kept: the thanks shows the site's inbox for anyone who wants a reply.

## 2026-11-18: an eBay row may be "Best price" again (owner)

The owner withdrew the 2026-11-14 rule that eBay is never "the cheapest" or "Best price": the genuinely cheapest row carries the badge and
the "Cheapest in" line, whichever row it is. `cheapestOf` (`lib/price-rows.ts`): an in-stock eBay listing strictly cheaper than the cheapest
store, and not more than 25% under it (`EBAY_MAX_UNDER_STORES`: that is a wrong product, not a deal), is the cheapest; TCGplayer was always a
candidate. Amazon still never is (its price is licensed for 24 hours and is not in the data). The summary (list tiles, alerts, reports, the
alert feed) stays stores only. Row order unchanged: eBay, TCGplayer, Amazon, then the stores.
## 2026-11-18: Barcodes on sealed pages (owner: "unique identifiers … are easy SEO results")

Search Console (TCGEmpire maintenance task `gsc-identifiers`, 90 days to 15 Nov): KaeYoung's every Google click came from a typed barcode,
and Gundam Compare's kit JANs and ScentCompare's EANs draw impressions too. TCGplayer's catalogue (`extendedData` "UPC") carries a barcode
for about half of the sealed products, so the import keeps it as `Product.upc` (`lib/gtin.ts`, the same file as TCG Prices): check digit
verified, an 11-digit UPC given back its leading zero, dropped when TCGplayer files one code on two or more products (a case code on every
blister). Never taken from a store title, never invented. The product page shows it with the TCGplayer ID, its Product markup carries
`gtin12`/`gtin13` and `productID: tcgplayer:<id>`, and `/api/search` finds a product by its whole barcode or TCGplayer id (exact only).
## 2026-11-18: Leave nudge, an A/B test of a small "Before you go" card (owner: "we could have pop up affiliate clicks")

The owner asked for more clicks on the paid links and said pop-ups that drive them are fine. The return nudge (earlier today) only
reaches visitors who clicked a store; most product-page readers click nothing. `components/LeaveNudge.tsx` (`lib/leave-nudge.ts`) shows
the page's OWN eBay and TCGplayer links for that product in the return nudge's small card, when a reader who clicked no buy link is
leaving: on a desktop when the pointer leaves the window through the top after 8 s on the page, on a phone after 35 s of reading with a
scroll. Never on load, never after any buy click this session, once a session and once every three days per visitor, never Amazon,
never a price or "best" claim, never a modal (a `role=status` card with a close button and an "Ad" label, gone after 25 s), yields
to dialogs, the rating card and the return nudge. Only on `/card/<slug>` and only when the page's own paid links name one product (ad
units that show other products are ignored).

- A/B: half the visitors never see it (localStorage `ln-arm`). `leave_eligible` {arm, trigger} fires in both arms, `leave_shown`
  and `leave_click` in the "on" arm, every `buy_click` carries `leave_arm`, and its links say `from=<placement>_leave`. Lift = paid
  buy clicks per eligible visitor, on against off; read after two weeks (2 Dec). Keep it if paid clicks rise and total buy clicks do
  not fall; otherwise remove it.
- Rollback: remove `<LeaveNudge />` from `app/layout.tsx`.
- Not on DexCompare or MTG Compare until their quick-view A/B test ends (3 Dec), so the two tests never mix.

## 2026-11-18: the Amazon button is amber, and the quick view's "See full page" is a real button (owner)

The owner wants the Amazon row to stand apart from the site's own buy button and from eBay's and TCGplayer's. `.btn-amazon` (`globals.css`) is now a calm amber
(`#F5A524`, hover `#DC8A0B`, 1px border `#B7791F`) with near-black words (`#111`, about 9:1), written with no theme variant so it reads the same in the light
and the dark theme (`tests/contrast.test.ts` measures it where it lists the class). `PriceTable` draws the Amazon row's link with it (the row on the product page
and in the quick view are the same component). The row's order, price, "Ad" pill, `rel="sponsored nofollow noopener"`, tracking and link are unchanged, and the
Cheapest logic is untouched. This reverses the old comment that kept Amazon's own orange off the site; the owner's call, but the Associates agreement's wording on
styling that could pass for Amazon's own is worth a look if Amazon objects. No priced row means no Amazon row (2026-11-12), so there is no unpriced search row to colour.

The quick view's bottom link ("See price history and details", a ghost button) became a full-width `btn-primary` at least 48px tall, "See full page: price history and
details", still pinned under the scrolling prices so it is on screen on a phone without scrolling. One button only. `tests/amazon-button-amber.test.ts` pins both.
## 2026-11-18: Share for a deal, and guides, sets and Deal Finder can be shared (owner)

Owner: "a share feature … the ability to share pages and guides", then "if you share … you can open Deal Finder … gives
incentive". Ported from TCG Prices (same `lib/share.ts` and `ShareButton`). Half of browsers (`share_arm` in localStorage,
`pickShareArm`) see "Share · get a deal"; after a share completes the button opens a small card under itself (the visitor's own
tap, ✕ to close) with today's best store deal in their market and a link to Deal Finder, from the static `/share-deal.json`
(`force-static`, built with the release, fetched only then). Store rows only, never eBay, Amazon or TCGplayer, and nothing that
was not already free. The other half is the control. Events `share { medium, arm }`, `share_unlock { medium }`,
`share_visit { medium }`. Guides, set pages and Deal Finder gain the button. Read the share rate per arm after two weeks; keep
the offer only if it raises sharing.

## 2026-11-18: the amber of the Amazon button is not Amazon's own orange

The first cut used #FFA41C, which is Amazon's brand orange. Amazon's Associates agreement bars styling that could pass for Amazon, so the button is now a distinct, calmer amber (#F5A524, hover #DC8A0B, border #B7791F, dark text #111): still clearly different from the site's normal buy button, not Amazon's colour.
## 2026-11-18: The cart A/B: half of the visitors see no cart

Owner, 2026-11-18: "I never intended the cart to be like a very big feature … we cannot sustain click leaks." On OP Compare the
share of visitors who clicked a buy link fell from 20-31% (1-13 Nov) to 11-12% on 14-15 Nov, the day a labelled "Add to cart" went
on every price row, with visitors flat (Vercel); OP Compare and Compare Empire have the cart switched off. Here it is a test:
`cartArm()` in `lib/cart-list.ts` puts each visitor in localStorage `cart-arm` "on" or "off" (50/50; storage that fails is "off").
The "off" arm sees no Add to cart button, and no header or bottom-nav cart unless its cart already holds lines. Every `buy_click`
carries `cart_arm`. Verdict 2 Dec: buy clickers and paid buy clicks per arm (the arms are equal halves of visitors). Keep the cart
only if the "on" arm is not lower; otherwise `cartArm()` returns "off" for everyone. Not on Dex or MTG Compare (their quick-view
A/B runs to 3 Dec).

## 2026-11-18: a return-visit beacon, so retention has a number on every site

Owner, 2026-11-18: "we want new visitors and we want to retain those visitors". Vercel Web Analytics cannot tell a returning
visitor from a new one, and Google Analytics runs on only four of the sites (consent-gated on two). `lib/return-visit.ts` keeps one
small localStorage record (`rv`: first day, last day, visit days) and `components/ReturnBeacon.tsx` (root layout, renders nothing)
sends ONE `return_visit` event the first time a returning visitor opens the site on a new day. New visitors send nothing (Vercel's
visitor count is the denominator), so it costs at most one event per returning visitor per day. Properties are buckets only:
`k` = "<days since last visit>:<page type>", `age` = days since first visit, `n` = visit days, `via` (direct, search, email, share,
social, ai, other), plus the arm of each live 50/50 test (`rn`, `ln`, `share`, `cart`, `watch`) so every retention lever reads its
return rate on against off. No id, date or URL leaves the browser. The identical file is in every Compare repo; read weekly by the
retention thread. Rollback: remove `<ReturnBeacon />` from the layout.

## 2026-11-18: "Watch this price" under the price, as a 50/50 test (retention lever 1)

Retention baseline (18 Nov): a RiftCompare account comes back about ten times as often as a plain visitor, yet the sister sites held 5
price alerts between them, because the alert ask was a quiet link under the long price table. `components/WatchPrice.tsx` adds a
one-tap "Watch this price · free email when it drops" button in the product header, beside "I own this", that opens the same shared
alert form in place (RiftCompare's alert service, double opt-in, weekly email still an unticked box). Half of the visitors (localStorage
`watch-arm` = off) see no button; the link under the table stays for everyone. The form now sends a window event `price-alert`
{kind: open | saved, from: top | page}; the page turns it into `watch_open` / `watch_signup` {arm, from}, and `watch_eligible` {arm}
counts once a visitor-day on a product page. Read ~2 Dec: alerts per eligible visitor and the `return_visit` rate of each arm. A button
in the page, never a pop-up. Rollback: remove `<WatchPrice />` from the card page.

## 2026-11-18: "Since your last visit": cheaper since you looked, as a 50/50 test (retention lever 2)

The owner (2026-11-18): "we want new visitors and we want to retain those visitors". A returning visitor had nothing new
to come back to. Now a product page notes, in the visitor's own browser, the lowest prices it showed (`SeenPrice`,
localStorage `seen-prices`, at most 30 products). On the first page of a LATER day, `SinceLastVisit` reads this site's
static `/alert-feed.json` (the same prices the alert service reads, rebuilt every release, CDN-cached) and, when a product
they looked at is now at least 1% cheaper in their market, shows ONE in-page line under the header naming up to three of
them with the old and new price (`lib/since-visit.ts`). Then the noted prices move to today's, so a drop is told once.

- Never a first visit (nothing is noted yet), never a pop-up or overlay, worked out at most once a day, one ✕ hides it.
  It is personal and conditional, so it does not count as the shell's one promo strip.
- 50/50 `since-arm`, assigned only when there is a drop to show: `since_eligible` {arm, drops} in both arms,
  `since_shown` and `since_click` {pos} in the "on" arm. `return_visit` now carries `since` (lib/return-visit.ts
  `ARM_KEYS`, the same file everywhere), so the lever reads its return rate on against off. Read about 2 Dec.
- Nothing leaves the browser but the arm and counts. Same-site paths only; prices are the feed's (store and TCGplayer
  in-stock lows, never eBay, never converted).

## Collection value card (owner, 2026-11-18: "we need more shareable artefacts")

My collection's "Share my collection" now draws a 1200×630 picture of the visitor's own totals (value, change since
added, item count, three most valuable items, "Track yours free at <host>") in the browser with a canvas
(`components/vault/collection-card.ts`, ported from TCG Prices) and hands it to the share sheet as a file; where files
can't be shared it saves the PNG and copies the link. No server, no function, no Vercel image cost, nothing sent to us.
Link: `/?utm_source=share&utm_medium=collection&utm_campaign=collection-card`. Counted in Vercel as `share {kind:
collection, how: image|text|saved|copy}`, only once it really went out.

## Movers and Deal Finder share images (owner, 2026-11-18: "we need more shareable artefacts")

`/movers` (this week's four risers and three fallers) and `/tools/deal-finder` (today's five biggest US store deals,
the `shareDeals` rows of the share-for-a-deal card: never eBay, Amazon or TCGplayer) get their own
`opengraph-image.tsx`, one image each, text only (2026-11-08 cost cap), a day in the CDN; their pages drop the
`images` key so the sibling file is the preview. `/movers` gets a share button (medium `movers`). Ported from TCG Prices.

## The weekly Hot 100 at /hot-100 — 2026-11-18

**What.** A new page, `/hot-100`, with its own share image: every product whose TCGplayer market price rose over the
last seven days, biggest rise first, up to 100, each with its place on last week's chart (▲ / ▼ / NEW). Built only from
the committed daily price history (`lib/hot100.ts`, pure; `hotInputs()` in `lib/data.ts` reads one history file per
set). A week with fewer real risers (products worth $3 or more) is the Hot 37, never padded with flat or falling ones,
the same honesty rule as RiftCompare's Hot 40. `/movers` links to it.

**Why.** Owner, 2026-11-18: RiftCompare's Hot chart works on Reddit as a plain link and title and brings real visits;
every site should have one stable URL to post once a week (tagged `utm_source=reddit&utm_medium=social&utm_campaign=hot100-<site>-<date>`).
Shipped with `[deploy] [urgent]` on the owner's ask for today's links. `tests/hot100.test.ts`.

## 2026-11-18: The dock A/B: the phone ad dock stays up above the bottom nav for half of the visitors

Owner, 2026-11-18: "right above the nav bar, we should have those ads show up … very, very visible for mobile phone users." Since
the phone bottom nav went on (18 Nov) the eBay/TCGplayer dock (`AdDock.tsx`) yielded to it: one bar at a time, the dock only while
scrolling down. `dockArm()` in `lib/dock-arm.ts` puts each visitor in localStorage `dock-arm` "on" or "off" (50/50; storage that
fails is "off"). "On": the dock no longer yields to `html[data-bottomnav]`; it is lifted 57px (the nav's height) with `translate`
while the nav shows, so both bars are visible and neither covers the other (dock 64px + nav 57px, about 15% of a phone screen,
under Better Ads' 30% line). Every other dock rule stands: never on the first screen or a product page, yields to other ad units,
the footer, dialogs and the keyboard, ✕ for the visit, labelled Ad, rel sponsored. "Off": unchanged. Every `buy_click` carries
`dock_arm`. Verdict 2 Dec: buy clickers and paid buy clicks per arm. EPN's Network Agreement (Exhibit A §1.4, §2.5) puts any
promotional method it does not expressly permit under prior written approval; the dock has run since 2026-11-06, this changes only
when it shows. Not on Dex or MTG Compare (their phone A/B runs to 3 Dec).

## 2026-11-18: A plain store that is cheapest gets a plain "Best price" tag, not the loud green

Owner, 2026-11-18. The row carrying the Best price badge was drawn loudly (green tint, green chip, the table's one filled button), and
when that row was a store that pays us nothing it pulled clicks away from our paid rows (eBay, TCGplayer, Amazon, Awin / Impact
stores). `bestTreatment()` in `lib/best-price.ts`: when the cheapest row is paid (`isPaidRow`: eBay, TCGplayer, Amazon, or a store whose
link goes through one of our programmes) everything stays exactly as it was; when it is a plain store, the row has no tint, the tag is a
small neutral chip (`BestPriceTag`), the price stays fully visible, the button is the calm one, and an "i" (title, aria-label, tap to
show a line) says "Prices and stock change: also check eBay and TCGplayer", naming only the rows the list really has and only when it
has one; never that eBay is cheaper. The phone top buy block and sticky bar (`CardBuy`) and the set quick-buy list use the same
test for their button. Not touched: sort order, which row is cheapest, links, rel, tracking, labels, JSON-LD, feeds, alerts, deal and
price-drop badges. Measure: paid clicks per 100 buy clicks (`buy_click`) before and after. `tests/best-price.test.ts`.
## 2026-11-18: Back in stock alerts on sold-out products, free for everyone

**Owner** (retention programme, decision card 18 Nov): back-in-stock alerts are free for everyone. RiftCompare's
`/api/sister-alerts` takes `kind: "restock"` with an email alone, under the same double opt-in (TCGEmpire #512).

**What.** `PriceAlertForm` is now two forms behind one name: with an in-stock store price in the visitor's region it is the
price-drop alert as before; with none it is "Email me when it's back in stock" (one email field, `kind: "restock"`). Both are
inline, never a pop-up, on the card page and the top watch strip. A sold-out product is not in `/alert-feed.json`; the service
holds a restock watch while its item is missing and fires on the first in-stock price. Event `restock_signup` {member, region},
read per site with the retention programme on 2 Dec. `tests/restock-alert.test.ts`.

## 2026-11-18: a singles store's card name in front of a sealed product's name is refused

Site loop check of the first import after the 2026-11-17 entry: store offers from `kind: "singles"` stores on the summary fell from 92 to 10, and no real sealed offer was lost to the new rules (the sealed and "both" offers that left had gone out of stock, or were cards). Three of the ten were still cards with a one-word name, which `strangerWords > 1` lets through: "Yubel" on the Ra Yellow Mega-Pack at US$4.80, "Steamroid" on Syrus Truesdale's starter deck at US$0.20, "The Tricky" on Legendary Collection 3 at US$0.60 (the last two have no TCGplayer price, so no band caught them). A real product's title opens with the product's own name or filler ("Yu-Gi-Oh!", "Pre-order", "Sealed"); a card filed under its set opens with the card's name. From a singles store, a sealed match whose title has any stranger word before the product's first name word (`leadingStrangerWords`) is now dropped. Only refuses; pinned in `tests/match.test.ts` with the seven real singles-store listings of that import. No deploy marker: the next daily import rebuilds the summary.

## 2026-11-18: The ad-look A/B: half of the visitors see the sponsored units in their brands' colours

The owner (18 Nov): the banner ads "can look more attractive … more decorated and more highlighted so people can actually click on
them". Since 12 Nov the units have been drawn in the calm palette (ink button, no brand colours). Now half of the visitors
(`lib/ad-look.ts`, localStorage `ad-look`, 50/50, storage failure is the old look) see look "b": the inline eBay / TCGplayer block
gets its brand's stripe along the top (eBay's four colours, TCGplayer's blue), a tint, a filled brand-colour button with a slow
shine, a lift on hover and the price in the brand colour; the phone dock gets the eBay stripe and a filled button; the leave
nudge gets the stripe and a stronger shadow. Paint only (globals.css, "The ad-look A/B", under `html[data-adlook="b"]`): no size,
position, timing, label, wording or rule changes, CLS 0, every motion off under reduced motion. `<html data-adlook>` is set when
a sponsored unit mounts, and buy_click carries `ad_look`. Read on 2 Dec: paid clicks per 100 visitors, "b" against "a"; the
winner becomes the only look. Not on Dex or MTG (their phone A/B runs to 3 Dec).
## 2026-11-18 — The bottom nav is a floating pill, and closing the cart gives it back

Owner, 2026-11-18: "after you open the cart and then you close it, the little bottom navigation disappears", and the nav should be
"the little football field kind of shape … floating above the bottom a little bit" (Catchback's), with the eBay / TCGplayer ad dock
sitting on top of it.

- **The bug.** A header that mounts the cart button twice (desktop and phone copies) mounted two `CartDrawer`s. Only one draws, but both
  ran the scroll-lock effect: the second saved the first's `overflow: hidden` as "previous" and put it back on close, so the page stayed
  locked and `BottomNav` (and the ad dock) read it as an open dialog forever. Now only the drawer that draws locks scroll or checks
  live prices (`mounted` in both effects). Sites with one header button never hit it, but carry the same guard.
- **The pill.** Geometry only, colours stay the site's own: 12px from each side (at most 460px wide), rounded ends, a soft shadow, and
  `bottom: var(--bn-gap)` where `--bn-gap` is `max(8px, safe-area − 14px)`, so it floats above the home indicator without the old full
  safe-area band. `--bn-h` (54px) and `--bn-space` (height + gap) are on `:root`; the stacked ad dock, nudges and toasts sit
  `var(--bn-space)` + a small gap up, and the body's bottom padding follows it. Hidden, it slides fully off-screen (transform only, CLS 0).
- **Measured** (local build, dock stacked): Pixel 7 412×915 nav + dock take 129px (14.1%); iPhone 15 393×852 with a 34px safe area
  143px (16.8%); iPhone SE 375×667 129px (19.3%); the old flush bar took about the same plus the full safe area.

## 2026-11-19: Core-update quality pass: stricter indexing, fewer links, ads below content, no leave pop-up, who runs the site

Google's November 2026 core update took YGO Compare from ~120 impressions a day to 0-9 (from 10 Nov). URL Inspection
showed formerly ranking pages (/sets/chaos-origins) "Crawled - currently not indexed" with no technical fault: a quality
verdict. 1,086 sealed pages asked to be indexed for 54 impressions in 56 days.

- **Indexing** (`lib/indexing.ts` `sealedAsksIndex` / `setAsksIndex`, applied in `lib/index-asks.ts` for the product page,
  the set page and the sitemap): a sealed page asks only when three or more stores list it and one has it in stock, or its
  set is upcoming, or Search Console shows people finding it (`lib/search-demand.ts`, a click or 10+ impressions in 56
  days, copied daily from the `demand` branch by `refresh-prices.yml`). A set page asks when two of its products do, or
  people find it, or it is upcoming. About 644 of 1,086 products and 218 of 446 sets ask; the rest stay live, noindex, follow.
- **Fewer links**: header menus show 6 types and 6 sets before their "All" link (was every type and 12 sets), three tools
  and the tools page, no forum, creators or feedback links; the footer drops seasonal sale pages, widgets, tools, forum,
  creators, feedback and list-your-store (the pages stay, linked from their hubs). Cross-site cluster tiles are off.
- **Ads below content**: the one ad block now sits after each page's own content (after the price table, the grid, the FAQ),
  never under the hero or the breadcrumbs. The exit "leave nudge" pop-up is off (`LEAVE_NUDGE_ON = false`).
- **Who runs it**: the about page names the co-founders (Bill and George), says AI tools help with code and guides while
  prices are read by a program, and gives the running cost (about A$790 a month for the group, our books to 15 Nov 2026).
  It no longer links to the sister sites from the body.

## 2026-11-19: The ad-intensity test — YGO Compare is a heavy site (owner)

The owner, 2026-11-19, after a week of turning ad ideas on and off: test it instead. "Dex Compare and Yu-Gi-Oh! Compare go super
heavy on ads, much heavier than ever done before. But people can still use the site once they close all the ads." Rift Compare and
MTG Compare stay light (both still rank) on the core-update quality pass's placement (#212 here): ads below the content, no exit pop-up.

The heavy set here (`lib/ad-heavy.ts`, `components/heavy/HeavyAds.tsx`, the root layout; `AD_HEAVY` is the one switch):

- **The banner pair again at the TOP** of every page, above the content (`InlineAds` with page `heavytop`, so its /go tags are
  `heavytop-banner-*`). The pair below the content stays. Browser only, its height held in the server HTML.
- **A "Recommended for you" pop-up** of six TCGplayer products that covers the page until it is closed (✕, "No thanks, continue to
  the site", Esc or the backdrop). Never on the page a visitor lands on (Google judges intrusive interstitials on the landing page);
  on the 2nd, 5th and 8th page of a visit, at most three a visit. Tagged `heavy-popup`.
- **A slide-in "Recommended on TCGplayer" card** after 12 s on a page without a pop-up, closable, at most four a visit (`heavy-slidein`).
- **TCGplayer only in the pop-up and the slide-in:** the eBay Partner Network agreement needs EPN's written approval for pop-up
  formats, and the owner chose to keep eBay out of pop-ups until it approves. eBay stays in the banners, the dock and the rows.
- The leave nudge stays off: it carries eBay. Everything is labelled "Ad" and never shown to ad-free members.
- CLAUDE.md's "no interstitials" line (owner, 2026-11-17) predates this; the owner's 2026-11-19 instruction is the exception for
  this site, and the line itself is left for the owner to amend.

The read is on 10 Dec. It compares the heavy pair (Dex, YGO) with the light pair (Rift, MTG) on paid buy clicks per 100 visitors,
earnings per 100 visitors, returning visitors and pages per visit, each against the same site's 4-17 Nov. Stop rule: switch
`AD_HEAVY` off if daily visitors fall 30% below the week before. YGO's Google impressions have been near zero since the core update,
so Search Console is only watched here, not used to stop the test.

## 2026-11-19: The dock A/B ends: the phone ad strip sits above the bottom nav for everyone (owner)

The owner, 2026-11-19: "I want it for all the sites, so people have like an ad on their phone right there." The dock A/B of
2026-11-18 (`lib/dock-arm.ts`) ends early with its "on" arm for every visitor: the eBay (and, where the site has it, TCGplayer) dock is
stacked just above the phone bottom nav whenever it shows, instead of taking turns with the nav. Its own rules are unchanged: after a
scroll, labelled "Ad", ✕ for the visit, never Amazon. `dock_arm` on buy_click now always reads "on".

## 2026-11-19 — Collector-first Premium page, members' collection history, Collection in the phone bar

Owner, 2026-11-19: Premium "very easy to get", with a trial and a page as attractive as RiftCompare's, freemium; and "replace the menu
with My Collection" on the bottom nav. YGO stays sealed-only until at least 9 Dec (decided with MTG Compare's card numbers).

- **/premium**: DexCompare's and MTG Compare's new page with YGO's facts: a hero with the 14-day trial, six tiles of what ships, a Free and
  Premium table and an FAQ.
- **Members' collection history and CSV** (DexCompare's `vault.ts` / `VaultView.tsx`): the panel now promises it, so the collection keeps
  `MEMBER_HISTORY_DAYS` for a member, with a chart and a spreadsheet export. Free visitors keep the change since their last look.
- **Bottom nav**: Collection (/collection) replaces Menu; the header keeps its menu button on phones. No eBay calls.

## 2026-11-19: No ads on Premium, account, collection, watches, sign-in or giveaway pages

A production check found /premium opening on phones under the heavy arm's two ad blocks, before its own heading. Premium promises
no ads, and these are conversion and utility pages, so the top banner, the phone dock and the heavy test's pop-ups stand down on
them (`lib/ad-free-paths.ts`, `AdRouteGate.tsx`, `tests/ad-free-paths.test.ts`). The heavy arm stays everywhere else.

## 2026-11-19: Search-engine-first audit after the November 2026 core update

Google's core-update guidance asks whether a page exists mainly to help people or mainly to catch a search, and names
content "spread across a large network of sites" and re-dating pages to look fresh as warning signs. What changed here:

- **Seasonal sale pages.** The same template put Boxing Day, January sales and Lunar New Year (and Valentine's Day where
  a site has it) pages on every Compare site, indexed all year, each listing the same deals as the Black Friday page.
  `saleIndexable` in `lib/sale-seasons.ts`: Lunar New Year and Valentine's Day pages are never indexed, Boxing Day and
  January sales only from three weeks before the homepage links them until a week after they end; out of season they are
  noindex, follow and out of the sitemap (`withoutOffSeasonSales`). The URLs stay live all year (URL freeze).
- **Honest sitemap dates.** About, methodology, store-listing and similar prose pages no longer carry a lastmod of the
  latest import: their words do not change with prices.

Black Friday and Cyber Monday pages are unchanged (in season). Judge the effect on 1 to 8 Dec against 3 to 9 Nov.

## 2026-11-19 — My collection needs an account; Sign in and Premium always visible

Owner, 19 Nov: "you can only use my collection if you are signed in and the login/signup button should be visible for all
sites", "premium should also be visible". `/collection` shows a sign-in card until this browser holds an account token; "I own
this" sends a signed-out visitor to `/account?next=…` first. The header's account link now shows at every width ("Sign in" in
words from 400px, the icon below), a gold "Premium" pill from md for non-members, and the phone menu opens with "Sign in / Sign
up" and "Premium · 14 days free". `/account` signed in is an account hub. Browser-only (one CDN copy per page); the collection
still lives in the browser. Same change as MTG Compare and DexCompare.

## 2026-11-19 — Continue with Google and Discord on /account

Owner, 19 Nov: Google and Discord sign-in on all our sites, accounts for retention. `/account` has "Continue with Google" and
"Continue with Discord" (`OAuthButtons.tsx`): plain links to RiftCompare's `/api/sister-premium/oauth/<provider>`, which runs the
provider's sign-in through RiftCompare's existing apps and comes back to `/account/verify#c=<code>&n=<path>`, the emailed link's own
door. One account across our card sites, linked by the verified address. A site with its own Google client keeps Google's in-page
button instead. `/account/verify` now lands on the page the visitor was headed to (or the account hub), and a failed round trip
shows its reason on `/account`.

## 2026-11-19: eBay's button is eBay blue again

Owner (2026-11-19): "our eBay clicks have still stagnated. We're nowhere near our all-time high … I really need to increase it."
Vercel buy clicks: eBay about 240 a day across the network before 12 Nov, about 170 since; 5-11 Nov vs 12-18 Nov DexCompare 706 to
489, RiftCompare 298 to 165, OP Compare 153 to 61. The fall starts on 12 Nov, when the calm palette made eBay's button ink;
TCGplayer, which kept its own blue button, rose (DexCompare 545 to 779, MTG Compare 160 to 363). So eBay's buttons wear eBay's own
blue again (#3665f3, white ink, fixed in both themes) on every site; nothing else about the rows changes (no outline, tint, order or
label), and the cheapest row keeps its mark. RiftCompare and OP Compare had started a 50/50 the same morning; it ended for
everyone. Read: eBay buy clicks per 100 visitors, the week after release vs 12-18 Nov.

## 2026-11-19: The price history chart draws two lines, OP Compare's look (owner)

Owner: "I really really like opcompare's price history where you have the tcgplayer market price as well as the cheapest
price locally. Can we pls copy it across all our tcg websites?" `components/PriceHistory.tsx` replaces `PriceChart.tsx` on
the card page and in the quick view (which lists at most 10 rows): the cheapest in-stock store price in the visitor's market
(solid red) against TCGplayer's market price (dashed gold, `data/history`, converted at the import's rate outside the US and
labelled "converted"), Now / Low / High / change from the store line, 7D / 30D / 90D / All tabs only where the history is
longer, and a crosshair tooltip with both lines. Either line draws alone where the other has no data. The axis ends on the
import's own day (`historyThrough()`), never the clock, so server and browser draw the same chart.

The store line is new data: the daily import now records the cheapest in-stock store price per product per market
(`lib/import/store-lows.ts`, `data/store-lows/<setId>.json`, change-only points in the market's own cents, 0 = nothing in
stock, never eBay, Amazon, TCGplayer or a pre-order; 730 days kept), the same file TCG Prices keeps. It was seeded once from TCG Prices' own record of the same sealed products (`tcgcompare` `data/store-lows`, kept since 2026-11-16 from this site's published prices), matched by TCGplayer product id; cards start from the next import.
Pure maths in `lib/history-chart.ts`, pinned by `tests/history-chart.test.ts`.
## 2026-11-19 — A graded-slab variant never prices the raw card

A store can sell a raw card and its slabs as variants of ONE Shopify product ("Near Mint" A$344, "Graded - Beckett
9.5" US$115, found on OP Compare). `pickVariant` took the cheapest in-stock variant, so the slab priced the card.
It now drops every variant `isGradedVariant` reads as a slab (PSA, BGS, CGC, SGC, Beckett, TAG/AGS grades, Graded,
Slab, ACE grading) before choosing; a product with only slabs gives no offer. `tests/graded-variant.test.ts`.

## 2026-11-19: Sign in is a filled button at every width, and the sign-in flow never names another site

Owner, 2026-11-19: "there should be a login or sign up button, very visible for new … or non-logged in users … I don't want them to
redirect. I don't want the [RiftCompare] logo to appear on any of the site signups."

- Signed out, the header's account link is a filled button in the site's own colour reading "Sign in" from 340px wide (the icon alone
  below that). Every header was measured at 360, 390, 430, 768, 1024, 1280, 1440 and 1536px: the button is on screen with no
  sideways scroll at each. Where the row was full, other items stepped aside (the Premium pill, a sections row or a sponsored link
  move to a wider breakpoint; the menu carries them), never Sign in.
- Copy on the sign-in, account, Premium, watches, alert and privacy pages says "our shared alert service" and "all our price
  comparison sites", never the name of the site that runs the shared account service.
- `next.config.js` rewrites `/account-service/alerts/(confirm|manage|unsubscribe)` and `/account-service/oauth/(google|discord)[/callback]`
  to the shared service, so alert emails and (once the owner registers the redirect addresses) Google and Discord sign-in keep the
  visitor on this site's own address. A rewrite is not a redirect: the address bar never changes.
## Amazon API allowance: mostly ScentCompare, card sites at zero (owner, 2026-11-19)

Amazon's Creators API limit is per Associates account (one a country), shared by every site on it: 1 call a second and
8,640 a day for the first 30 days (the US until about 8 Dec 2026), then 1 a day per US$0.05 of shipped revenue the API
referred in 30 days. The owner: "be very frugal", no Amazon calls for card sites ("people aren't buying on Amazon"), and
half or more for ScentCompare, the best performer. Each site's daily calls (environment variables can only lower them):

| Site | searchItems a day (US / other) | getItems at build (US / other) |
|---|---|---|
| ScentCompare | 2,000 / 600 | 200 / 100 |
| KaeYoung | 600 / 300 | 100 / 60 |
| DexCompare | 300 | 30 |
| MTG Compare, WargameCompare | 100 | 20 |
| Compare Empire | 100 | 30 |
| CamCompare | 150 (AU only) | about 30 (AU only) |
| Rift, OP, YGO, Lorcana, Cyberpunk, Gundam (and kits), Bandai, SportsCardCompare, TCG Prices, Figure, Motor | 0 | 0 |

US total at most about 3,600 calls a day (ScentCompare about 61%, ScentCompare and KaeYoung together about 81%), against
8,640 until about 8 Dec 2026 and a revenue-based limit after it (1 a day per US$0.05 of API-referred shipped revenue).

Here both defaults are 0: no search, no price call; the Amazon row keeps its tagged search link. Raising them is the owner's call.

## 2026-11-19: [urgent] needs eight hours too: a network ceiling of 57 builds a day

[urgent] in a commit subject used to skip the 12-hour gap altogether. On 17 and 18 Nov the network built production 94
and 137 times a day, almost all of them [urgent] (about eight builds per site per day), and Vercel reached $10.27 a day
against the $6 cap: every build rewrites the ISR cache and burns build CPU. `scripts/vercel-ignore-build.sh` now builds an
[urgent] commit only when production last built at least `URGENT_MIN_GAP_HOURS` (8) ago; a plain [deploy] still waits 12.
So one site builds at most three times a day, and the 19 production projects at most 57 a day (normally about 25).
Batch urgent changes into one release instead of one per merge. Pinned by `tests/deploy-gap.test.ts`. The same change
went to every Compare site's gate.

## 2026-11-20: a title naming a longer set is that set's, and three more card/foreign leaks

An audit of the 18 Nov import (in-stock store prices under 60% of TCGplayer's market) found the plain "Legendary
Duelists Booster Box" (market US$213) and "Booster Pack" carrying about 70 offers from Soulburning Volcano, Synchro
Storm, Duels From the Deep, Rage of Ra and Season 1-3 listings: a title without "1st Edition" missed its own product
(which needs the edition word) and fell to the shorter set's, the only product whose name it still covered.
`matchSealed` now refuses a product when the title carries the whole name of a longer set built on the product's set
name ("Legendary Duelists: Soulburning Volcano" over "Legendary Duelists"), unless the product's own name carries those
words (TCGplayer files "Raging Tempest Special Edition Box" under Raging Tempest). The same rule keeps "Dragons of Legend:
The Complete Series" packs off the Dragons of Legend pack, Round 2 off Battle Pack 2 and "Onslaught of the Fire Kings"
off "Fire Kings". It only refuses. Also left out now: Italian listings marked "ITA" (never "1a Edizione" alone, which
Italian shops write on English boxes), German "XXXX-DE" / "DE 1. Auflage" packs, movie-pack cards coded "MVP1-ENSV5",
and "1st Edition Rare" singles. Pinned in `tests/match.test.ts`.

## The Hot 100's share image shows the chart with photos (2026-11-20)

The owner's Reddit snapshot posts (a title and a link, nothing else) live on the link's thumbnail: the Rift "rising cards"
snapshot gets about 2,000 views a day each. Our Hot 100 image was a text list. It now draws the #1 riser large with its
TCGplayer photo and #2 to #6 beside it with theirs, each with its real 7-day rise and price, from the same `hotChart` the page
lists. The photos (TCGplayer's 200-pixel images) are fetched when the image is drawn, once a day (ISR, a day), each with a
six-second timeout and kept only as PNG or JPEG (`src/lib/og-photo.ts`); a photo that fails draws a plain tile. Every other
share image stays text only (the Vercel cost cap, 2026-11-08): this is the one a link post lives on.

## 2026-11-20: A "Join the Discord" box with a reason, linking the family's one hub

The owner asked why the Discord had 9 members after five months: the only link anywhere went (from RiftCompare's menu) to
a server the owner does not run, with two empty channels and no reason to join. The family now has ONE hub, the owner's
server "TCG Deals & Restocks" (the sealed restock and price-drop feeds on top, a channel per game). This site links its
own never-expiring invite code, so the server's Invites list counts the members each site brings with no tracking of
ours. `DiscordCta` ("Restock and price-drop alerts, free on Discord") sits under the price table on the product page and
in the footer: never above a price, never a pop-up. `tests/discord-cta.test.ts`.


## 2026-11-20: The Hot 100 share image shows rises AND drops (owner)

A Reddit reply to a Hot 100 link post asked for "the biggest drops. I just want to rip and play"; the owner: every snapshot
thumbnail is half biggest rises, half biggest drops. `hotDrops` in `lib/hot100.ts` is the chart's rule the other way (the same
seven days and $3 floor, biggest fall first, from the same history); the share image draws the week's top rises beside its top
drops, and `/hot-100` lists up to 20 drops under the chart. Nothing new is read. `tests/hot100.test.ts`.

## 2026-11-20: A Santa hat on the logo and lights under the header

**Owner, 2026-11-20:** "change the logo for all of our websites so that it's Christmas themed now. Put a Santa hat on top
of the logos … and add some decorations here and there, like some Christmas lights … and yeah, Santa Claus." The owner
asked for hats and lights by name, so they come back after the 2026-11-08 tone-down, kept to the header.

- The logo mark wears a Santa hat (class `xmas-cap` on its wrapper), a string of lights hangs under the sticky header
  (`xmas-garland`), and the home page's gift-guide line, where there is one, gets a small Santa. All of it is the
  `xmas-logo` block in `globals.css`, the same block on every Compare site (RiftCompare's DECISIONS has the history).
- CSS only: three inline SVG data URIs (~2.5 KB of stylesheet), no request, no script, no animation. Every piece is
  `position: absolute` and `pointer-events: none`: no layout shift, no tap caught, nothing in the server HTML changes
  but two class names, so titles, metadata and structured data are untouched. Favicons and share images are unchanged.
- Off switch: `CHRISTMAS_FESTIVE_LAYER` (`lib/season.ts`, the `data-festive` attribute on `<html>`); the Christmas window
  also ends it on 27 December by itself. Remove after New Year: delete the block and the two classes.
- Off switch: `CHRISTMAS_FESTIVE_LAYER` (`lib/season.ts`, the `data-festive` attribute on `<html>`); the Christmas window
  also ends it on 27 December by itself. Remove after New Year: delete the block and the two classes.

## The Hot 100 sells, not just ranks (2026-11-20)

Reddit link posts land on `/hot-100`, and those visitors almost never clicked buy (13–19 Nov, across the network: Rift's
Reddit visitors 0.7%, MTG's 2.9%, MTG's Hot 100 0 of 732, against 12–23% from Google; the buy-clicks boardroom, move 2).
The page now has a "Shop the top risers" strip in the first screen (the top three, `SealedQuickBuy` with
`from=hot_quickbuy`), and every row carries the cheapest in-stock price in the visitor's market and a Buy button
(`HotBuy.tsx`) that opens the quick view, whose table puts eBay and TCGplayer first. Both read only `summaryOf(id).best`,
already in memory for the page: no new data read, no fetch, the page's day-long cache unchanged. Read on 27 Nov and
4 Dec as buy clickers among visitors with a reddit.com referrer; the target is 8% or more.

## One-tap price and restock alerts for anyone signed in (2026-11-20)

As MTG Compare (2026-11-19; boardroom: one-tap restock and price-drop alerts, free for all, alerts stay free). Signed in with any
account (free or Premium), the card page's alert (`components/PriceAlert.tsx`) is one button: "Alert me under <10% below today's
lowest in-stock price in the visitor's market>", with "Pick my price" beside it, or, sold out there, "Tell me when it's back in
stock". The account's token names the address (no email field; no confirmation when the address is verified). Signed out, the
ordinary form, unchanged; the server HTML is that form. Nothing saves or opens by itself.

## 2026-11-20: A "keep up" strip on the Hot 100 (owned audience)

The Hot 100 is where Reddit posts land, and Reddit visitors rarely buy (about 2.3% click a buy button, against about 19% from
Google), and a Reddit visitor who does not buy is gone. Under the first buy cards, before the chart, the page now offers two ways
to come back: the week's biggest price drops by email (the existing weekly email on RiftCompare's shared alert service, kind
"weekly", double opt-in; this site keeps no address) and the Discord hub through this site's own invite code
(`components/KeepUpStrip.tsx`). Inline, never a pop-up, no heading, a fixed minimum height so nothing moves. It is not an A/B
test: it is on for everyone. Measured as `weekly_signup` with placement `hot-100` (an existing event, no new event name) and
the invite's uses in Discord. The email promises the week's drops, which is what the weekly email sends, not the Hot 100 chart
itself.

## 2026-11-21: A listing's handle can refuse a sealed match when it names a longer set

The 19 Nov import after the "longer set wins" rule (2026-11-20) left the plain Legendary Duelists box with two store offers, both
real, and the pack with one leak: Urban Empire's in-stock pack titled as plain Legendary Duelists at handle
`yu-gi-oh-soulburning-volcano-booster-pack`. `matchSealed` now takes the listing's handle (`handleOf`), and its words count only
for the longer-set check: a handle naming a longer set built on the product's set name refuses the match, as the title would.
It never helps a match. Replayed on the 19 Nov data (7,144 store offers), it drops four, all a different product: that pack, a
Rarity Collection II pack on the first Rarity Collection's page, an Onslaught of the Fire Kings deck on the Fire Kings deck, and
a 25th Anniversary LOB box on the Unlimited LOB box.


## 2026-11-21: A Cyber Weekend sign-up under the real drops (owned audience)

The Black Friday and Cyber Monday pages carry one sign-up directly under the real-drops block: the weekly drops email (KeepUpStrip,
placement `black-friday`, email only because the Discord box sits lower on the page) on the sister-alert sites, a free-account
prompt on the account sites. The weekly email has its own Black Friday (27 Nov) and Cyber Monday (30 Nov) editions on RiftCompare's
service (TCGEmpire DECISIONS, same day), so a sign-up before 26 Nov gets the Black Friday one. Inline, never a pop-up; real drops only.

## 2026-11-21: A deck display needs "display" in the title; a tin never takes one loose pack

The 20 Nov import (after the handle rule) still had two kinds of wrong price on sealed pages. The Legend of the Crystal Beasts
Structure Deck Display (US$29 market) carried 47 stores' single decks at US$8-15: a title with no edition missed the
"[1st Edition]" deck and fell to the display, because five of the display's six name words is the "near-complete" score. And
401games' and shopverse's loose tin packs (`...-2022-tin-of-the-pharaohs-gods-booster-pack`, US$5.95) sat on the whole tin,
because the site's type rules read anything with "tin" as a Tin. `matchSealed` now refuses a deck product named "Display"
unless the title says display, and a Tin whose name has no "pack" when the title or handle names one booster, loose or mega
pack (singular). Both only refuse. Checked against the 20 Nov offers: every real deck-display offer (mechagames, progressccg,
onboardgaming and others) says display in its handle; a single deck with no edition named is now no match rather than a guess.

## 2026-11-22: Bot rules never untag a real person

The owner (22 Nov): "make sure that there are literally zero false negatives when you filter bots, and false positives are okay."
A buy link sent untagged to a real person is a lost sale; a bot sent tagged costs nothing we can see. `lib/bot-click.ts` had
untagged anything with no Accept-Language, no Sec-Fetch-Mode, or a Sec-Fetch-Site of "none" or "cross-site". Real people
send all of those: iOS before 16.4 and some in-app browsers send no Sec-Fetch-*, and a link opened from Discord, an email, a
pasted URL or a translate proxy is "none" or "cross-site". "yandex" and "baidu" also matched real browsers' UAs (YaBrowser
builds, baiduboxapp). Now `looksLikeBot` (the one thing that untags) is only an empty User-Agent or a self-named crawler or
script; the header checks moved to `suspectClick`, which at most leaves a click out of the server-side click log, never the tag.
The 10-14 Nov crawler with full browser headers will reach the networks tagged again: accepted by the owner's rule.

## 2026-11-22: A giveaway, run by RiftCompare's points engine

**Decision.** `/giveaway` (static) shows this site's prize (three Beyond the Brave 1st Edition booster packs, under A$20 at
Australian stores), its points, the leaderboard and the official rules; the home page carries `GiveawayHomeBanner` under the hero
while it is open, and the menu's "Guides & news" lists it. The entry panel (`components/giveaway/`) sends the visitor's stored
RiftCompare session (`lib/premium-member.ts`) to `https://riftcompare.com/api/sister-giveaway`, and the board reads RiftCompare's
CDN-held `/api/giveaway/leaderboard?site=ygo`; the draw (a public drand number), the winner's email and claim form, and the
address are all RiftCompare's (TCGEmpire DECISIONS.md, 2026-11-22). This site stores no address and holds no key.
`lib/giveaway.ts` repeats the prize and dates of RiftCompare's `ygo-beyond-the-brave-2026-12` entry and must change with it; a new
round every two months.

**Why.** Owner, 2026-11-22: "make all of that ... for ... Yu-Gi-Oh Compare ... a less than $20 most recent booster pack ... a point
system ... every 2 months".

## 2026-11-22: A sequel number reads both ways, a reprint names its reprint set, a lone EN### is a card

**Decision.** Three refusals in `matchSealed` and `looksLikeCard` (`src/lib/import/match.ts`), each pinned in
`tests/match.test.ts`:
- A sequel number right after a word ("Rarity Collection 2") also reads as its roman spelling ("ii") and back, never as a
  count ("2 Players", "2 Pack"). The title then scores on its own product, and the shorter set's product is refused by
  the longer-set rule.
- A title or handle that says "reprint" names TCGplayer's "(2020 Date Reprint)" set, whatever year the store prints: the
  original printing refuses it when such a set exists.
- A card number standing alone ("...-dueling-mirrors-en073-triple-tactics-thrust"), run into the next word, or a "PSA 10"
  makes the listing a card.

**Why.** Audit of the 21 Nov import: 31 stores' Rarity Collection II boxes and packs on the first Rarity Collection's pages,
about 40 reprint packs, boxes and decks on the original printings (Realm of Light reprint deck at US$6.40 on the US$21
original, Light of Destruction reprint packs at US$3.99 on the US$20 Unlimited pack), and three single cards (one graded)
on the US$35 Dueling Mirrors tin. Replayed on that day's offers with each handle as the title: 72 of 7,068 change, all
of them these listings; no other offer moved.

## 2026-11-23: "Share this deal with your group chat" on the product page

`components/DropShare.tsx` (ported from DexCompare) sits under the price header: the phone's share sheet, else one line copied with
the cheapest in-stock STORE price in the visitor's market (`dropText` in `lib/share.ts`: never eBay, TCGplayer or Amazon, never
converted, "Pre-order: " when that offer is one) and this page's link tagged `utm_source=share&utm_medium=drop`. A separate component,
so ShareButton's share-for-a-deal A/B test is untouched; event `share { medium: "drop" }`.

**Why.** On 22 Nov a CA$89.99 Delta Reign ETB pre-order at Cardboard Hero took ten referral orders in 41 minutes, almost none through
a click we tracked: the store link had been pasted into a restock chat. People share drops anyway; this makes the link they paste ours.
Owner, 2026-11-23: "apply all these learnings to all the other sites". Read `share` medium `drop` and `share_visit` a week after release.

## 2026-11-23: YGO Compare: a real profile page, and sign-in slides inside the one-prompt-a-visit budget

**Decision.** `/account` signed in is now a profile (`components/account/ProfileHub.tsx`): who, Free or Premium, four tiles (the
collection's value today from this browser's list and `/prices.json`, the price alerts, the giveaway points, Premium), the
giveaway's check-in and invite link in place, a "get the most from your account" checklist, and the Premium card for a free
account. Signed out, `/account` puts the sign-in slides (`SignInSlides`, "panel") beside the form. The slides sell only the FREE
account, one true benefit each (the giveaway while open, alerts, the collection, one account for every card site): no price, no
Premium, nothing the copy rules ban. The home page's one promo banner is the slides for a signed-out visitor (the giveaway is its
first slide) and the plain giveaway banner for everyone else, so the page still carries one. `SignInCorner` (new here; this site had no
corner card): a signed-out visitor is asked for a free account, never money; never on a visit's first page, after a scroll, closed
for 7 days, never on the account pages, on product pages (`/card/`) only from 1024px. It is the visit's ONE self-opening prompt
(`lib/prompt-slot.ts`): it stands down when the rating card, the return nudge or the heavy-ad test's pop-up or slide-in (to 10 Dec) had the visit, and the
rating card stands down after it. It never shows on a page that already carries the slides (the home banner).
Every sign-in prompt links `/account?src=<surface>`; the sign-in sends it on, and RiftCompare stamps a new account
`sister:ygo:<surface>` (TCGEmpire `sisterSignupSource`). Events: `signin_prompt` {surface, step}, `signin_prompt_click`,
`signin_complete` {src, method}, `profile_view`.

**Why.** Owner, 2026-11-22: "Can we significantly uplift the profile pages and the sign in and login incentive ... especially
dexcompare and mtgcompare". In the week to 22 Nov, 118 of 125 new reachable people were RiftCompare accounts and Dex and MTG, with most of the Google traffic, added 6. Owner, 2026-11-23: "keep user experience high and not flooding them with ads and
information" (ops/product-ux/page-budget.md): hence one prompt a visit and nothing on the first page.
Ported from MTG Compare (mtgcompare, same date) and DexCompare.

## 2026-11-23: The pages past the home page: a filter bar on type pages, a folded sets list (ported from TCG Prices)

Owner: "we spend so much time on the landing page that we've kind of forgoed the database pages, the filters … and hubs."
On a 390px phone `/sealed/booster-box` was 53,791 px (330 tiles, no filter, no sort), `/sealed` 36,753, `/sets` 24,372.
After: 8,779, 5,998 and about 4,000. Ported from TCG Prices (tcgcompare #165), same files:

- **`/sealed/<type>`**: `FilterGrid.tsx` renders EVERY tile in the server HTML, most likely to be bought first (`rankProducts`;
  it was newest set first), folded after 40. `ListControls.tsx` is the bar: name filter, sort (popular, newest set, price up
  or down, most stores) and "In stock now". It only hides tiles and sets CSS `order`: no fetch, no navigation, no query string;
  the choice is in the hash. Scripts off: a `<noscript>` rule shows every tile.
- **`/sealed`**: ten of each type, most popular first (it was 24, newest first), one sideways row on a phone.
- **`/sets`**: `FoldFinder.tsx`, a find box and the newest 30 sets as rows, "Show all" for the rest. Every set link is in the HTML.

Unchanged: URLs, titles, canonicals, h1s, JSON-LD types, the price table, the ad block's place under the grid and the heavy-ad
test's arms (nothing here reads or moves them). No new prompt or banner. `tests/list-controls.test.ts` pins it. Read 7 Dec with
TCG Prices: buy clickers per 100 on `/sealed/*`; if worse, newest-first goes back as the default sort.
## 2026-11-23: "Is it worth it?" is written from each product's own data (SEO quality pass)

A live audit of the sitemap's product pages on 23 Nov (24 random pages per page type, text inside `<main>` without the header,
footer, nav and forms, 5-word shingles shared by more than a fifth of the sample counted as template) found a median of
**57 words of a page's own** on YGO Compare's `/card/*` (19 of 24 under 80), against 653 on DexCompare's product pages. The
"Is it worth it?" section was one sentence with the name and two prices slotted in: the same paragraph on all 645 indexed
product pages, the shape of the scaled content Google's core updates demote.

`lib/buyer-read.ts` (pure, `tests/buyer-read.test.ts`) now writes the section from the product's own prices, stock and
history, choosing each sentence's form from the data: each market's in-stock store count, cheapest and dearest and what the
gap saves; how the cheapest US-dollar store compares with TCGplayer's market price (never a converted price); one store
versus many, sold out, pre-orders only; TCGplayer's lowest listing and the cheapest US eBay Buy It Now (never counted as
stores); TCGplayer's market price since we started recording it, its tracked low and high with dates and where today sits;
the set's release date and age, the product's rank among the set's priced sealed products, and how many of the set's
cheapest pack it costs (a price ratio, never a claim about contents). Nothing is said without data on the render to back it,
and a product with little data gets a short section, not padding. On the 645 indexed products the section goes from ~25
words, identical in shape everywhere, to a median of 125 words of the product's own (10th percentile 59). The same file is
copied into TCG Prices, BandaiCompare and Gundam Compare. Judge on 1 to 8 Dec against 3 to 9 Nov with the other quality
changes; no URL, title, h1 or h2 changes.

Set pages too: `setRead` in the same file writes "<set> prices at a glance" under the product grid from the set's own
products (release and age, how many have a TCGplayer price and their range, how many are in stock at a US store and which has
the widest choice, how many a US store sells under TCGplayer's market price and the biggest gap, the biggest 30-day move, and
the box-to-pack price ratio). Stores only; each market's prices in its own currency. The live audit found a median of 68 words
of a set page's own; the new section adds a median of 91 on the 225 indexed set pages. The marketplace and import advice
sentences that would repeat on every page were left out on purpose: they are template text.


## 2026-11-23: Clicks that feel instant, on the real URLs (NavBoost)

Owner, 23 Nov: "I want the sites to be very, very fast to use ... clicking all the tabs". Ported from TCG Prices (its DECISIONS.md,
same date). `components/NavBoost.tsx`, one delegated listener mounted once in the layout, nothing in the server HTML: a same-site
link starts loading on touch-down, on a 65 ms hover and on keyboard focus (`router.prefetch`, once a visit); the main tabs are
fetched once when the browser is idle (skipped on Save-Data and 2g); and a tap draws a line on the top edge until the new page is
in. The viewport prefetch `components/Link.tsx` turns off for cost stays off (`tests/nav-boost.test.ts`). Never `/go`, `/out`,
`/api`, a sponsored link, a new-tab link or another host. Measured on TCG Prices (emulated phone, tap to first paint): a warmed
tab 871 to 567 ms. Rollback: remove `<NavBoost>` from the layout.

## 2026-11-23: A single pack never takes a tuckbox or a count of packs; a re-release is a reprint

**Decision.** Two refusals in `matchSealed` (`src/lib/import/match.ts`), pinned in `tests/match.test.ts`:
- A single booster pack (a pack product whose name counts nothing: no box, blister, tuck, display, bundle or N-pack) refuses
  a title that counts several packs: a tuckbox, a mini box, "4 Packs", "24 Bags", "2-Pack Blister", "Pack of 3". A bare
  "9-pack" still matches: stores write the card count that way ("Booster Pack 1st Edition 9-pack"). A product that counts
  its packs ("Retro Pack 2 Box (3-Pack)") refuses a title counting a different number.
- "Re-release" / "rerelease" reads as "reprint", so the original printing refuses it when a "(2020 Date Reprint)" set exists.

**Why.** Audit of the 22 Nov import (the first after the 2026-11-22 entry, which it verified: Rarity Collection II rows moved
onto their own pages, the reprint rows and the Dueling Mirrors cards left). 3-pack tuckboxes (US$19-69), 2-pack tuckboxes,
2025 Mega-Pack tuck boxes (US$9-25 on the US$4.81 Mega Pack), 2-pack blisters, a "Mini Box 4 Packs" and a 24-pack "Box 24
Bags" (A$148) sat on single packs' pages. Replayed on that day's 7,043 store offers with each handle as the title: 35
offers drop, all of them these listings; none moves to another product and no other offer changes.

## Black Friday page: one deal list, deals above the fold (owner's review, 2026-11-24)

The owner reviewed DexCompare's Black Friday page and asked for the changes "urgently" on every site: deals above the fold with a
one-line intro, one list with a toggle, a discount badge on every row, filters and sort, sticky section chips, per-row freshness,
delivered price, a sparkline, plain labels, one affiliate disclosure, aligned rows, the store button primary and eBay a text link,
bigger thumbnails, one slim alerts bar, phone rows with 44px targets, and click and scroll tracking per section.

- The page's lists (US "under TCGplayer", each country's "under other stores") are ONE list (`lib/sale-deals.ts`,
  `lib/sale-deals-data.ts`, `components/SaleDeals.tsx`). Each row is the cheapest in-stock store price for a product in one country,
  and both savings are measured against that price; the toggle ("Under TCGplayer" / "Under other stores today") picks the basis
  that badges and ranks, a country select picks the market (the visitor's own once the page loads; the server HTML is the US). The
  struck price is that basis's reference, labelled for screen readers, never "was".
- The strongest 48 rows per country and basis ship to the browser, so the filters run without a request and the page stays light.
- A row whose store was read more than 12 hours ago says so in amber (the store's own `meta.stores[...].at`). Delivered price
  only where the store's shipping was read; otherwise "Shipping at checkout". The sparkline is the country's cheapest in-stock
  store price per day (`data/store-lows`), the last 30 days.
- Clicks keep going through `/go` with `from=<page>_list` (and `_list_ebay`); `bf_section` counts each section's first view
  (scroll depth), `bf_filter` each filter used. The weekly email box became the alerts bar after the fifth row (email, Discord,
  Telegram).

## 2026-11-24: The owner's UX review, site-wide (ported from DexCompare)

The owner reviewed DexCompare on desktop (AU) on 2026-11-23 and asked for the fixes "urgently" on every site (DexCompare's
`apps/dexcompare-sealed/DECISIONS.md`, "The owner's UX review", P0 and P1). What YGO Compare took, and what it left:

**P0**
1. **No interrupting ads.** The heavy test's pop-up now opens at most ONCE a visit, from the 2nd page, never while a text field has
   focus or a key was pressed in the last 5 s (`lib/visitor-busy.ts`), and only when the visit's one prompt slot is free. The
   slide-in card is gone (it covered tiles). The sign-in corner and the rating card ask `visitorBusy()` too. The owner's rule
   overrides the heavy-ad test (2026-11-19, read 10 Dec): the 10 Dec read compares desktop before and after this release's deploy
   time separately, never pooled (cut time in ops/product-ux/log.md).
2. **Fresh prices.** Pages said "checked 30 hours ago". Cause: one import a day, which GitHub starts 7 to 12 hours late, and on
   24 Nov a manual release six minutes before the data commit made the 12-hour gate skip the day's prices. `refresh-prices.yml` now
   runs twice a day (12:17 with eBay, 00:17 without, so the shared eBay app's day is unchanged), both commits carry `[deploy]`
   and the gate still allows one production build per 12 hours. `freshness.yml` (every 2 hours) restarts the import with eBay off
   and fails red (GitHub emails the owner) when the data is over 12 hours old, or the last release over 26. The ops monitor's
   import check is ok under 14 hours, red from 26.
3. **Sort and filter on every listing of 8+** (`ListControls`, `FilterGrid`; type pages and now set pages): price both ways,
   % under market, newest set, most stores; set, era (release year), edition (1st / Unlimited) and price band. Price per pack is
   left out: TCGplayer files no pack count for YGO sealed and a count is never guessed. Language is left out: the site matches
   English product only, so the edition is the split a buyer reads.
4. **One visible order.** YGO's grids have no ad tile among the products; the default order is named ("Most popular") in the bar.
5. **Typo-tolerant search** (`lib/search-fuzzy.ts`, `/api/search`): shorthand becomes product words ("bb" → booster box, "sd" →
   structure deck), a word that matches nothing is replaced by the nearest catalogue word (1 edit for 4-6 letters, 2 for 7+), and the
   box says "Showing results for …"; still nothing, it lists the most widely stocked products as "Popular right now".
6. **Less above the title.** The heavy test's banner pair at the top of every desktop page is gone (the pair below the content
   stays), and the sale line under the header closes with ✕ for 7 days (`StripClose`).

**P1**
- **Stores first, marketplaces below** (10): on the product page the stores lead, cheapest first, and eBay, TCGplayer and Amazon sit
  under a labelled "Marketplaces · Ad" row. This reverses the pinned-at-top order (2026-10-27, 2026-11-17) for the product page only;
  the quick view and the phone buy block keep theirs. Click guard: eBay and TCGplayer clicks per 100 product views at release+2d.
- **One primary action** (11): "View deal" stays the button; the thumbs hide on phones; the cart button is a quiet "Save".
- **The cart is the Shortlist** (12): every label says Shortlist / Save, and the drawer says what it is each time it opens ("We sell
  nothing: you buy at each store on its own site"). The `/cart` URL stays (URL freeze).
- **Jump links** (13): Prices, History, Facts, Is it worth it?, sticky under the header, plain anchors (the h2 outline is unchanged).
- **One discount definition, on the badge** (8): "N% under market" (TCGplayer's market price) or "under median" (the middle store
  price), the definition on hover. The sale pages' badges are the Black Friday entry's.
- **One-line intros** (14) with "How it works" (/methodology) on the type, sealed, sets and deal-finder pages.
- **Reliable images** (15): an image that fails is tried once more after 1.5 s, then shows the site mark (`ImageFallback`).
- **Not taken: delivered price by default** (9). YGO's store offers carry no postage (only eBay rows do), so a delivered order
  would be eBay's alone; the item price stays the order and eBay rows keep their "≈ total".

**Measure** (24): `search_zero` and `search_fixed` (Vercel) count sent searches that matched nothing or only after a correction,
the words only. The other P2 items (Deals menu, set logos, alert pattern, a11y, performance, mobile pass) are not in this release.

## 2026-11-24: Past page 3 is not "found" (page scorecard, job D)

The first page scorecard (`/mnt/project-files/strategy/page-scorecard-2026-11-23.html`) marked YGO pages that rank past position
30 with no click "noindex or merge". Most of its YGO list was already handled: the single-card URLs, `/cards/*`, the card
`/blog/*-most-valuable-cards` guides and `/tools/demand` and `/tools/trade` 301 since sealed-only (2026-11-06); Google's 28-day
window still shows them. Two real gaps were left:

- `lib/search-demand.ts`: a page with 10+ impressions in 56 days counted as "found" and kept asking to be indexed whatever its
  rank, so set pages Google only shows at position 31+ (Duel Devastator at 34, Speed Duel Battle City Finals at 37, one product
  each) overrode the data rule of 2026-11-19. Impressions now count only at an average position of 30 or better; a click always
  counts, and a row with no position keeps the old reading. On the 24 Nov data this takes those two set pages out of the
  index and changes nothing else (every product page and the other set pages keep their answer).
- `/tools/selling-fees` (a card-selling calculator on a sealed-only site, position 45, no clicks) is noindex, follow. It stays
  live and linked; it was never in the sitemap.

Not taken: the scorecard's other "noindex" set pages (Maximum Gold, The Grand Creators, Shadow Specters, Chaos Impact,
Ignition Assault, The Lost Millennium) still ask, because two or more of their products are real comparisons (3+ stores, one
in stock). They are the products' hub, and noindexing a hub over its indexed products would cut the internal path to them.
Their fix is "enrich" (unique price text), not noindex. Nothing is deleted and no URL changes.

## 2026-11-25 — Fiverr usability review, ported from TCG Prices

A paid tester's think-aloud on TCG Prices (tcgcompare DECISIONS.md, 2026-11-25) asked whether we compare every store or only the
ones that pay us, and found the product page's top too wordy. Ported here: under the price table, "Every store we track is
listed, whether it pays us or not, in price order" linked to /methodology; "I own this" (its hint now a tooltip) and "Share deal"
(was "Share this deal with your group chat") in one row; a long one-word store name wraps instead of pushing the price table
past a phone's edge. Cart and watch wording wait for their A/B verdicts.

## 2026-11-25: A year from 2020 on is a reprint run; a display refuses a single

**Decision.** Two more refusals in `matchSealed` (`src/lib/import/match.ts`), pinned in `tests/match.test.ts`:
- A title or handle naming a year from 2020 to 2039 reads as "reprint", as "re-release" already does (2026-11-23). Every set
  TCGplayer gives a "(2020 Date Reprint)" printing is older than 2020, so the original printing refuses it. It only refuses:
  the reprint set's products still need their own words in the title, so these listings drop rather than move.
- A display refuses a listing whose title or handle says "single" or "1P".

**Why.** Verifying the 24-25 Nov imports after the 2026-11-23 entry: all 35 multi-pack rows it targeted are gone and nothing
else was lost. The audit then found the 2025 run of Retro Pack 2 ("blister-2025", "2025-booster-pack") still on the 2009 pack,
the 2024 Retro Pack run on the 2008 pack, seven stores' "Saga of Blue-Eyes White Dragon 2022 Unlimited Edition" (the 2022
reprint) on the 2013 Unlimited deck, two "Realm of Light 2024" decks on the 2014 deck, and a "Mini Box Display ... 1P Single
Pack" at US$9.99 on the US$34 Midterm Paradox display. Replayed on the 25 Nov data's 7,039 store offers with each handle as
the title: 17 drop, all of them these listings; no other offer changes.

## 2026-11-25: The banner pair mid-page on the home page, and ad columns in the empty sides of a wide window (owner)

The owner, 2026-11-25, looking at the home page on a desktop: "Why are the display ads at the very bottom of the site? I think that in
itself is an issue … there's so much space on the left and the right side of the website."

- **Home page: the eBay and TCGplayer banner pair moves up** from under the FAQ to right after the product shelf (the first thing the
  visitor came for), before Latest sets, the guides and the FAQ. Still never in or under the hero, never above the first products
  (the 2026-11-19 quality pass), still ONE block. Card, set and list pages keep the pair straight after their content (price table,
  grid), which is already where a reader finishes.
- **Gutter ads** (`components/GutterAds.tsx`, `.gutter-ads` in globals.css): from 1440px wide, one slim labelled column in each empty
  side of the window, eBay on the left and TCGplayer on the right (a light-ad site keeps the TCGplayer column only). They are sized to
  the gutter beside the page's 1152px content (about 110px at 1440, 180px at most) and stay 14px clear of it and of the window; they sit
  absolutely inside `<main>` with a sticky card, so they start under the header line, end where the content ends (never over the
  footer) and never take width from the page column. This reverses "never re-add rails" (2026-11-13) on the owner's own word; unlike
  the 2026-11-06 rails, the page column keeps its full width at every size.
- Same rules as every unit: browser only (nothing in the server HTML, absolutely placed, CLS 0), labelled "Ad", rel sponsored through
  /go under `gutter-ebay` / `gutter-tcg` (and `-all`), the import's own tiles (no request), never Amazon, never for ad-free members or
  in the app, never on the ad-free pages (`AdRouteGate`). Static: nothing animates or opens. Below 1440px nothing mounts; phones keep
  the dock.
- **Read:** gutter clicks per 100 desktop visitors from the release, and whether desktop buy clicks per visitor hold (a fall of 10% on
  the home page or the product page means the columns go: render nothing in `GutterAds`). Part of the heavy/light read on 10 Dec.

## 2026-11-26: the lively look (the site's own colours, a hero that moves, cards that catch the light); the Christmas lights go

**Owner.** "Some of the sites like YGO Compare is so dull. And I honestly don't really like the Christmas lights on the very top
… when experiences are very dull people aren't going to be like, wow, I found this really cool site, you should check it out …
we want it to be a very nice experience, because even though it doesn't increase the functionality, it's like, oh, look, these
sites are amazing."

**What was wrong.** Since the 2026-11-06 engine port this site wore Gundam Compare's blue on near-black: `globals.css` kept the
engine's tokens (its own comment said "Gundam Compare blue"), while `site.config.ts` and the icon had always said gold. Nothing
on a page had a colour of its own, and the minimal look (2026-11-13) had rightly removed the blocks without giving the page
that was left any character.

**Decision.** A presentation change only, in `globals.css` ("The lively look" block and the tokens at the top), with five small
markup hooks (`Hero.tsx` HeroArt, `Section.tsx` `.sec-h`, the product page's `.pp-frame` / `.pp-price`, `.list-h1`, `.ftr`):
- **Colours.** Dark (the default): a midnight violet page, Millennium gold as the brand (buttons, links, prices), the logo's
  ember as the accent, violet as the light behind the page. Light: warm ivory, royal violet as the brand, gold as the edge. Gold
  cannot be read as text on ivory, so the two themes swap which of the pair is pressed and which shines. `tests/contrast.test.ts`
  still measures every filled control from the tokens (the dark surface it pins moved).
- **The hero.** A summoning circle of our own drawing (rings, ticks, two squares and two triangles: plain geometry, nobody's
  seal, logo or card art) turns slowly behind the headline; four face-down cards of our own design float at the sides from
  1100px; the game's name is written in foil that light runs across; the search has a lit edge; the six ways in each have a
  card frame's colour. Still words, a search and ways in, never a product (2026-11-13 stands). The art is under 1.5 KB of
  server HTML, aria-hidden, absolute (no layout shift), with no image and no script.
- **Everywhere else.** Two fixed lights behind every page, a thread of gold and violet under the header and over the footer, a
  gold diamond on section titles, a glowing underline on the chosen tab, a halo and a band of light on a product's plate under
  the pointer, prices in the brand's strong colour, a short gold bar under a list page's h1, and on the product page the photo
  in a ring of turning light with the market price in foil.
- **Signing in is the violet button** (`.hdr-signin`), so it never passes for the gold Premium pill beside it.
- **Phones:** the product page's header Share button is hidden under 640px (the title was squeezed to one word a line; the
  "Share deal" link two rows down is the same action).
- **The Christmas lights are removed** on every site (`.xmas-garland`), the owner's words above. The Santa hat on the logo, the
  gift-guide line and the 3px hairline stay until the season ends.

**What it does not change.** No URL, title, description, heading text or order of blocks; no ad's place (another thread is
moving the eBay and TCGplayer blocks); the price table's rows, order and buttons; the one-prompt-a-visit rule. Motion is
transform, opacity and gradient position only, all of it inside `prefers-reduced-motion: no-preference`
(`tests/minimal-look.test.ts` pins that, that the look loads no image, and the hero's markup).

**Not verified here.** The cloud sandbox cannot load TCGplayer's image host, so the look was checked with stand-in product
photos; check the live product tiles and the product page's ring after the release.

## 2026-11-25: Best Basket is back, as a Premium plan with shipping borrowed from the sister sites

The owner (2026-11-25): Best Basket "on all the sites as premium", after users asked for it. `/tools/best-basket` (retired to
`/tools` on 2026-11-06, a page again; noindex, never in the sitemap) takes the shortlist's products and splits them across
stores for the lowest total with shipping. It runs RiftCompare's solver unchanged (`lib/basket-optimize.ts`), the same port as
DexCompare (CompareEmpire #369) and MTG Compare (#278).

- **Shipping is borrowed, never guessed.** This site measures no store's postage. DexCompare and MTG Compare measure it every
  week at each Shopify store's own checkout. A shop's postage does not depend on the game, so
  `scripts/borrow-shipping.ts` (in `refresh-prices.yml`, never fatal) copies those measurements onto our stores. A store is
  matched by host AND market, never by name, and only in its market's own currency. The result is written to
  `data/shipping/borrowed.json`, which covered 414 of 484 stores on the first run. A store with no measurement is left out of
  a basket and counted, never priced at zero. The ops monitor's "Best Basket shipping" check watches the file's age and
  coverage.
- **Rows:** in stock, from a store whose last good read (`meta.stores[key].at`) is under 48 hours old. Never a pre-order (an
  unreleased set, the offer's `preorder` flag, or "pre-order" in the title or link). Never TCGplayer, eBay or Amazon. These are
  Rift's rules after the Sprite Fountain report (TCGEmpire #653).
- **Free vs Premium:** everyone gets the delivered total and the saving. The store-by-store plan (`/go` buy links, each
  store's shipping, the one-store order) is returned by `/api/basket` only when RiftCompare's sister-premium status says the
  token is Premium right now. It is withheld in the response, not hidden with CSS.
- **Placement:** one link on `/cart` once the list holds two or more products. There is no pop-up.

## 2026-11-26: the phone's home page, tidied (one path: the headline, the search, six products)

**Owner, 2026-11-26:** "we should still tidy up the landing page for our sites a little bit, because I think there's just too
much going on, especially for mobile phone."

**Measured at 390px before:** 6,305px tall. Above the first product: the sale strip, the gift pill, the headline, three lines of
sub-text, the search, six market chips, six tiles in three rows, a line of counts and the giveaway card. The first product began
on the third screen.

**Now, below 640px only:** the headline, the search, the six ways in as ONE sideways row of chips, then the shelf (six products
and the button to the rest), then the giveaway, the ad block, three sets, the guides and the questions. 4,745px, and the first
products are on the first screen. Hidden on a phone: the gift pill (the sale strip is the page's one promo, page budget rule 4),
the sub-line, the hero's market chips (the header's chooser is on the same screen), the line of counts, the shelf's notes, the
shelf's products after the sixth and the fourth set. The giveaway moves under the shelf by `order`, on a phone only.

**Unchanged:** the HTML is the same at every width, so a crawler, find-in-page and a desktop see every block; no URL, title,
heading or JSON-LD changes; no ad moves (the ads thread owns placement). CSS only, in one block at the end of `globals.css`
("The phone's home page, tidied"); the hooks are `hero-gift`, `hero-markets`, `home-flow`, `home-give`, `home-shelf`, `home-sets`.

**Read:** phone bounce (non-Reddit) and buy clickers per 100 on the home page, the week after release against the week before.

## 2026-11-26 — The home page's description opens with "YGOCompare", and the structured data names it

**Why (Search Recovery; Bill asked whether the sites show on Yahoo and DuckDuckGo):** both use Bing. Checked 26 Nov: 17 of
18 active sites come first (or near it) for their one-word brand on Yahoo and DuckDuckGo. YGO Compare does not appear at
all for "ygocompare": Bing corrects it to "gocompare". The home page is indexed in Bing (URL Inspection: "Indexed
successfully"), but Bing flagged its meta description as too long.

**Now:** the home description starts with `SITE.shortName` ("YGOCompare") and stays under 160 characters; the
Organization and WebSite JSON-LD carry `alternateName: ["YGOCompare", "ygocompare.com"]`. Title and URL unchanged.

**Read:** "ygocompare" on Yahoo and DuckDuckGo around 10 Dec.
## 2026-11-26 — Member rewards on the account page

Owner (26 Nov): "we really, really need a loyalty system ... on all of our Empire websites", one that never runs at a loss. The
shared account service keeps one points balance (RiftCompare `lib/loyalty.ts`, `/api/loyalty`, DECISIONS there, "Compounding daily
streaks, and member rewards"); this site draws it in its own name on the account page (`components/account/MemberRewards.tsx`),
posting the member's token as every other account call does. A daily check-in is 1 point on day 1 of a streak, one more each day in
a row, up to 10 a day; points buy 7 days of Premium (300 points, once a month, never for paying subscribers). It loads after render,
opens nothing by itself and shows on no other page (one prompt a visit at most). Points have no cash value and never change giveaway
entries.

## 2026-11-27 — Black Friday mode for one day (owner)

Owner, 27 Nov: "for one day, have the site turn into Black Friday mode … advertising way more about products and links". For
Black Friday in every time zone (00:00 UTC 27 Nov to 10:00 UTC 28 Nov, `lib/bf-mode.ts`) the promo line under the header becomes
one bold Black Friday bar: the Black Friday deals page, and a labelled TCGplayer sale link (/go from=bf_mode). Same
place as the line, in the server HTML, never a pop-up, fixed or floating; ✕ hides it for the visit. The browser re-reads the
clock, so a cached page reverts on time with no build; the files can go after Cyber Monday.

## 2026-11-27 — Penny, the mascot who suggests a first search

Owner, 27 Nov: "cute little things that are smiling, welcoming, inviting … a little mascot saying, hey, search this term
here … people really like being told what to do". Penny, a smiling ginger cat who waves (our own flat SVG, no game or
character art), sits under the home page's search with "New here? Search your first item. Try one of these:" and three
example searches for this game. A tap types the example into the search box and runs it (a plain GET form is sent).
`components/MascotGuide.tsx` is the same file on every card site; only the examples differ.

- Inline in the hero, server-rendered, no layout shift. Never a pop-up, an overlay or a second prompt (one prompt per visit).
- One short wave on load and on hover, none under reduced motion. Neutral bubble that reads on dark and light.
- The h1, title, meta, URLs and order of the page are unchanged; the hero gains one line of text and three buttons.

## 2026-11-27 — Black Friday mode runs to the end of TCGplayer's sale (owner)

The owner asked the same day for "a lot more effort this weekend into Black Friday and Cyber Monday … capture this
opportunity with TCG Player", so the bar (`lib/bf-mode.ts`, `BfModeBar`) no longer stops at 10:00 UTC on 28 Nov: it runs
until 04:00 UTC on 1 Dec, when TCGplayer's sale ends (11PM 30 Nov New York). Its label follows the weekend (Black Friday,
Cyber Weekend from 28 Nov 10:00 UTC, Cyber Monday from 30 Nov 05:00 UTC), and on Cyber Monday it links the Cyber Monday page.
Same place, same ✕, no pop-up; it still switches itself off with no build. Delete the files after the sale.

## 2026-11-27 — "Sale: 10% store credit" on the TCGplayer row while its sale runs (owner)

The first hourly read of Black Friday (27 Nov, 00:00 to 12:00 UTC) had buy clickers up 48% across the card sites, but TCGplayer
was only 9 to 20% of them, and the owner asked to "capture this opportunity with TCG Player". So TCGplayer's own row in every
product price table carries a small chip saying what its sale is (`TcgSaleChip`, 9AM 27 Nov to 11PM 30 Nov New York time,
`lib/bf-mode.ts`). It is drawn only in the browser after the clock is read, so cached HTML never shows it outside the sale. It
ranks nothing and marks no row the cheapest. Delete it with the bar after the sale.
Released at 14:12 UTC on 27 Nov once the 8-hour gate opened: the bar through Cyber Monday and the TCGplayer sale chip.

## 2026-11-27 — TCGplayer's sale card, once a visit, to the end of its sale (owner)

The owner asked for "a pop-up on every single website" for TCGplayer's Cyber Weekend sale, naming the 10% store credit and
"some items to get started". `TcgSalePopup.tsx` (drawn by `HolidayStrip.tsx` beside the Black Friday bar) is a small labelled
Ad card in the corner, or a short sheet along the bottom on a phone: no backdrop, nothing blocked, ✕ or Escape closes it for
good. It opens only while the sale runs (`tcgSaleOn`, 14:00 UTC 27 Nov to 04:00 UTC 1 Dec), nine seconds into a page, never
while a text field has focus or a key was pressed in the last five seconds, and only when it can take the visit's one prompt
slot. Its three links are this site's own tagged TCGplayer searches; no eBay and no Amazon (pop-ups are TCGplayer only). It
is off by itself when the sale ends. Not on Compare Empire, KaeYoung or ScentCompare: TCGplayer sells nothing they compare.

## 2026-11-27 — The rating card no longer asks on its own

Owner, 27 Nov: "make sure that users have a good experience … not too many pop-ups … the feedback pop-up on Rift Compare
can be taken down a little because we already have enough feedback". The rate-us corner card never opens by itself any
more (`AUTO_ASK = false`); a "Rate us" link still opens it. During Cyber Weekend the visit's one prompt goes to the sale card.

Released at 22:40 UTC: TCGplayer's sale card, owner asked for urgent releases.

## 2026-11-28 — The offer calendar: the sale bar and card keep running after Cyber Weekend

The owner, 28 Nov: the Cyber Weekend bar and TCGplayer's sale card brought a record day of TCGplayer earnings, so "keep the
banners going and the pop-ups going" after the sale. From the end of TCGplayer's sale (`BF_MODE.end`, 04:00 UTC 1 Dec) the same
bar, and on the card sites the same card, carry `lib/offer-calendar.ts`: the season in New York time (Christmas from 1 Dec, last
orders from 14 Dec, after Christmas from 26 Dec, the new year 1-7 Jan, everyday deals the rest of the year), a site's own dated
event when it names one, our own page for each, and only a partner offer its own help pages state as standing (TCGplayer: free US
shipping on Direct orders over $50, help.tcgplayer.com "Buying from TCGplayer Direct", read 28 Nov). Never an invented discount,
code, credit or countdown (`tests/offer-calendar.test.ts`). The card keeps its rules: once a visit, the visit's one prompt slot,
never while typing; after the sale its ✕ keeps it away for 7 days instead of for good. Both re-read the clock in the browser, so the
switch needs no build. Change a partner line only after reading its page again.

## 2026-11-28 — A display priced like one of its units is that unit

Live 28 Nov: j2games' "...midterm-paradox-mini-box-display-toys" (US$11.99, in stock) sat on the Speed Duel GX: Midterm
Paradox Mini Box Display (US$33.34 market). One mini box is US$9.45, so the listing is one mini box, but 36% of the display
is inside the quarter-to-4x band and its words match the display. The import now finds each display's own unit (same set,
TCGplayer's name without "Display", `displayUnits` in `lib/import/sanity.ts`) and refuses a store row priced at most 1.5x
that unit's market and under half the display's (`pricedAsOneUnit`). It can only refuse. Replayed on the 28 Nov data: 1 of
79 display store rows drops, this one. A display with no unit product in its set keeps the old band only.

## 2026-11-29 — Prime Protector is asked for prices as Austria

Prime Protector (primeprotector.at), one of the eurozone shops of the EU sweep (2026-11-26), failed the import's currency
check every day since: asked with `?country=ES` (the eurozone default in `countryOf`) its Shopify Markets answers in US
dollars, so the import refused it. Asked as `AT` it charges EUR (Gundam Compare #281, MTG Compare). Its row now carries
`country: "AT"`; every other eurozone store keeps ES (`tests/store-country.test.ts`). The currency check is unchanged.

## 2026-11-29 — European shops' words for the box, the pack and 1st Edition

The 26 Nov EU sweep added 115 eurozone shops; on their sample titles 728 of 1,145 matched nothing. Most of that is the
rule that stays: a title that does not state its edition is not guessed. But many did state it, in their own words:
"1. Auflage", "1a Edizione", "1.Edition" for 1st Edition, "Display" with no "box" for the booster box, and a lone
"Booster" for one pack. `sealedTitle` in `lib/import/match.ts` spells those out, and `matchSealed` tries it ONLY when
the title as written matched nothing, so no earlier match can move ("Magnificent Maestros Display" keeps its own
product). The local edition words count only beside an English marker (EN, ENG, Englisch, Inglese, Anglais…), and a
bare upper-case DE/FR/IT/ES/PT refuses the spelling-out: German shops print German product the same way.

The same read found a hole in `isForeign`: "(DE)", "(FR)", "(IT)" sat inside FOREIGN's `\b…\b`, where a bracket after a
space never matches, so "Magnificent Maestros | Box (DE)", "[DE] Magnificent Monsters Box", "Structure Deck Yugi Muto
(IT)" and nine other German, Italian and French listings were on English products' pages. `FOREIGN_TAG` reads a
bracketed language tag on its own ("(EN/DE)" stays a two-language listing). It can only refuse.

## 2026-11-30: LAST CHANCE on TCGplayer's final day (owner: "make it bright and flashy, very urgent")

Cyber Monday in Sydney (owner, 2026-11-30): "a pop-up on all our websites … last day to get 10% store credit for every TCG player
purchase … moving … last chance, last chance". From 2026-11-29T20:00Z (`BF_MODE.lastChance`) to the sale's end (04:00Z 1 Dec) the
existing TCGplayer card (`TcgSalePopup`) turns into the LAST CHANCE card: a red scrolling "LAST CHANCE" marquee, a flashing border, a
"Sale ends in 31h 05m 09s" countdown that ticks off the real clock and removes the card at zero, and TCGplayer's own two or three
tagged links. The bar's chip flashes LAST CHANCE on the sites that carry the sale link. Facts claimed are only TCGplayer's own (10% store
credit, 11PM New York time on 30 Nov, from its Impact affiliate email of 17 Nov and its banners). It keeps every UX rule: once a visit
(the same prompt slot), never while the visitor is typing (opens 5 s in rather than 9), no backdrop, nothing moved, no eBay or Amazon
link, affiliate tags untouched, `prefers-reduced-motion` stops the movement. One deliberate exception to "closed for good": the earlier
✕ does not keep THIS card away, because the final push is a new message; its own ✕ keeps it away for six hours. The offer calendar
takes over after the sale as before. The files can lose the last-chance code after 1 Dec. `tests/bf-mode.test.ts`.

## 2026-11-30 — The offer calendar knows the year's named shopping days (owner)

Bill (2026-11-30): "make sure we are prepared for these". `offerPhase` (lib/offer-calendar.ts, the same file in every site) now
names the shopping days that have a fixed rule: Black Friday to Cyber Monday (from 2027, the day after the fourth Thursday of
November; the year BF_MODE runs TCGplayer's own sale it keeps the slot), Green Monday (second Monday of December), Boxing Day,
Lunar New Year (published dates in `LUNAR_NEW_YEAR`), Valentine's Day (9 to 14 February) and Singles Day (11 November). The
chip and the TCGplayer card's headline follow it; the words still claim only TCGplayer's standing offer. A sale whose dates its
organiser announces each year (Prime Day, Click Frenzy, EOFY, a partner's own promotion) is never guessed: a standing weekly
watch adds it as a site's OfferEvent or a new BF_MODE once it is published.

## 2026-11-30: Tools hub, selling-fee calculator, movers and store-picking page go in the sitemap (crawl audit)

The crawl audit found `/tools`, `/tools/selling-fees`, `/movers` and `/how-we-pick-stores` indexable and linked from the nav
but missing from the sitemap. `/tools/selling-fees` and `/how-we-pick-stores` were already in `PROSE_PAGES`, so leaving them
out was a slip. TCG Prices had the same gap (tcgcompare #244).

## 2026-11-30: The sale card sits above the buy bar on phones (Click Integrity)

TCGplayer's sale card (`TcgSalePopup`) is fixed to the foot of a phone screen at z-index 60, exactly where the product page's quick-buy
bar sits, and it stays until ✕: it hid the bar's buy button. On DexCompare, phone store clicks per visit fell from about 0.50 to 0.30
(and 0.18 under LAST CHANCE) from the day the card shipped, while TCGplayer clicks only rose from 0.05 to 0.10. Now, while the bar shows,
the card's bottom edge sits above the bar (globals.css): both stay on screen, and the card's rules (once a visit, never while typing, ✕)
stand. Owner, 2026-11-29: deploy sale work urgently and ignore the deploy limits. `tests/tcg-card-buybar.test.ts`.

## 2026-11-30 — The TCGplayer sale card never covers a bar at the foot of the screen

On phones the sale card (TcgSalePopup) is a sheet along the bottom at a high z-index. On Dex it hid the quick-buy bar from 28 Nov and phone store clicks per visit fell by about a third (Click Integrity). While the card is open it now checks the bottom edge every 600 ms. Any fixed or sticky bar there (a quick-buy bar or a dock) lifts the card above it. The same code is on every card site, because each has its own bottom bars. Rides the next release: the CSS lift (Click Integrity, same day) already shipped for the quick-buy bar, and its !important rule wins where both apply.

## 2026-11-30: Guides say who publishes them (core update guidance)

Owner, 30 Nov: fix SEO in line with Google's core update guidance. Its self-assessment asks "who created the content", and
a guide here named only the site. Each `/blog/<slug>` now shows "Published by Bill and George" (linked to /about, where
they are already named) with a link to /methodology. It says "published by", never "by", and the Article JSON-LD keeps the
site as author: the founders publish the guides but do not write each one by hand. Set pages already
follow their products into the index (`setPageAsksIndex`), so nothing else changes here. TCG Prices got the same byline
and its own set gate (tcgcompare #247).

## 2026-11-30: A sibling set's listing never takes a "Battles of Legend 1" pack, and an empty tin is no tin

A price audit of in-stock store prices against TCGplayer's market found Monster Mayhem and Glorious Gallery packs (US$2.49 to
US$3.90) on the Battles of Legend: Chapter 1 pack, and an "empty tin" (US$1.95) on the 2021 Tin of Ancient Battles.
"Chapter" is a match stop word, so that set reads "battles legend 1" and a sibling set's words plus a "1" were enough. The matcher
(`matchSealedAs`) now refuses a product when the title or handle names another whole set, neither set's words sit inside the other's,
and all this set says is in that name or a 1 to 2 digit number (a year such as 2011 is a real word, so the 2011 Duelist Pack Tin
keeps its match). A title or handle saying "empty tin/box/case/display" refuses any product that does not say empty. Both only refuse.
Replay of every store offer's handle on the 30 Nov data: 5 of 7,562 change, all of them these listings. Not acted on: the CA$19.99
"booster box" on the World Championship 2026 pack and the Spirit Charmers deck-display at US$19.99 still need the live titles.

## 2026-11-30 — The last-day sale card is calm (owner)

Bill (2026-11-30): the flashing red LAST CHANCE card was "way too salesy". The last-day card is now a large white card labelled
"Cyber Monday · last day" with the time left as plain text: nothing flashes or moves and nothing is red. The everyday offer card
takes the same palette, and the bar's chip no longer flashes. Same rules: once a visit, never while typing, no backdrop.

## 2026-12-01 — Premium keeps the ads (owner)

The owner found that "no ads" was a Premium perk while most new accounts were on a free pass or the free week, so those visitors saw no eBay or TCGplayer links at all. Those ads are useful to a buyer and are the sites' income, so **members see every ad**. The `data-adfree` flag is never set now (the boot script is empty, the sync only clears a leftover one) and every "no banner ads" / "ad-free" line is gone from the Premium copy. The pop-up rules still hold: one a visit, never while typing, no eBay or Amazon in pop-ups.

## 2026-12-01 — Christmas gift ideas in the TCGplayer card (owner)

Bill (2026-12-01): after Cyber Monday the site should be poised around Christmas, with pop-ups that carry suggestions. From the end
of TCGplayer's sale through the offer calendar's Christmas phases, the TCGplayer card is a big, calm gift guide: the calendar's words
(TCGplayer's standing offer only) and four gift ideas, each a tagged TCGplayer search. Once a visit, never while typing, nothing flashes.

## 2026-12-01: YGO Compare drops the horizontal banner pair on wide windows; one banner below (owner)

Same call as DexCompare's (owner: "get rid of the horizontal ones since the vertical ones are all we need"; the A/B tests show extra ads
are not winning). `InlineAds` is hidden from 1440px, where `GutterAds` (heavy: eBay left, TCGplayer right) shows, and below that it
draws ONE banner: TCGplayer's, or eBay's only when TCGplayer has nothing to show. The pop-up cadence is unchanged.

## 2026-12-01: The sale bar's paid link is its button

Owner (1 Dec): "make the see the deals underlined and the ad the actual button for all sites". The partner link (eBay Daily Deals or
TCGplayer's standing offer) is the yellow pill with its "Ad" label inside; our own deals page is an underlined link. Released urgently on the
owner's go (decision card, 1 Dec 07:36 UTC).

## 2026-12-02: "Share this deal" button retired

The group-chat share button under the best price (DropShare, 23 Nov) logged 2 shares and 0 visits from its links across all nine card sites from 23 Nov to 2 Dec, including Black Friday and Cyber Weekend. Product & UX rule (24 Nov handover): near zero after Cyber Weekend means remove it to cut clutter (UX guard, Bill 23 Nov). The component and its mount are gone; the text helpers in lib stay (tested, cheap) in case a share idea comes back as a test. The regular Share button is unchanged.

## 2026-12-02: Every page carries the ads, whoever is visiting

Owner: "every single user must be able to see the ads", Premium and signed-in visitors included. The 2026-11-19 ad-free pages (Premium,
account, sign-in, collection, watches, giveaway) are gone: `AdRouteGate`, `lib/ad-free-paths.ts` and their test are deleted, and the
root layout mounts the gutter columns, the dock and the pop-up unwrapped. A page that mounts no banner of its own (those pages, guides,
About…) now gets one from the layout (`LayoutBanner`, `lib/ad-pages.ts` lists the pages that already carry theirs, so none shows two).
`tests/every-visitor-sees-ads.test.ts` pins it, including that no ad component reads who the visitor is. Rules unchanged: one prompt per
visit, never while typing, no eBay in pop-ups, no Amazon in pop-ups or the strip, never in the app.

## 2026-12-03: eBay, TCGplayer and Amazon lead the one price table again (owner)

Owner, 2 Dec (all sites): "eBay and TCGplayer should behave exactly like the other store prices … except they have an extra best price tag
(if they are), are always shown on top, and have coloured buttons." This reverses the 2026-12-02 "cheapest first, marketplaces in a labelled
block below the stores" (BUG-02, `data-marketplaces` in `PriceTable.tsx`), on the full page and in the quick view. `lib/price-rows.ts`
`display` puts the pinned eBay and TCGplayer rows first, then a stale marketplace row, then the stores by delivered total, then out of stock;
Amazon (a live price from its own API only, never a non-API number) sits right under them. The Best price tag stays on the truly cheapest
row, whichever it is. Rows keep the store layout, cart button and stock age; eBay and TCGplayer keep their blue buttons and "Ad" label.
Links, tags and rel="sponsored" unchanged.

## 2026-12-03: The pop-up advertiser test, TCGplayer's card against live eBay listings

The owner (2026-12-03): "change the pop up ad from TCGplayer to eBay listings across all sites and see if that gives us more
revenue". An explicit, one-off override of the standing "no eBay in pop-ups" rule, for this test only. Only a split can show
whether eBay earns more, so it is 50/50 by visitor, not a switch (RiftCompare DECISIONS.md, 2026-12-03, has the full entry).

- `lib/popup-arm.ts` + `lib/popup-ab.ts`: the corner card (`TcgSalePopup`) is `tcg` (today's) or `ebay` for half the visitors,
  sticky in localStorage `pop-arm`, 3 Dec 03:00 to 10 Dec 03:00 UTC (`POPUP_TEST`), then everyone is back on TCGplayer's card.
  The eBay arm keeps every rule of the slot (once a visit, never while typing, the visit's one prompt, no backdrop) and shows up to
  four live eBay listings from this site's own day-old eBay data (cardAds tiles through /api/popup-ebay): no new eBay call. Labelled "Ad · eBay", rel sponsored,
  its own EPN placement (`from=ebay_popup` on /go), never Amazon. A market with fewer than two listings shows TCGplayer's card and is recorded
  `ebay_empty`. The last-day Cyber Monday card is never part of it.
- Measured with `popup_shown {arm, site, market}` and `popup_click {arm, site, kind}` (3 properties each) and the networks' own
  custom id per placement; read on 6 Dec (first) and 10 Dec (earnings per exposed visitor). Keep eBay: `popupArm()` returns `ebay`.

## 2026-12-03: Giveaway rounds, winners spotlight and next giveaway (YGO)

Owner (2026-12-03): winners get a spotlight, the next giveaway starts as soon as this one closes, and the rules say what happens
if a winner does not reply. RiftCompare holds the entries, the draw, the claim form and the automatic redraws (TCGEmpire PR "Giveaway
winners spotlight..."); this site keeps a copy of the rounds (`GIVEAWAY`, `GIVEAWAY_NEXT`, `currentGiveaway` in `lib/giveaway.ts`) that must match
RiftCompare's `GIVEAWAYS` entries. The next round opens 15 Dec 2026 00:00 Sydney, closes 14 Feb 2027 23:59, drawn 15 Feb. `/giveaway` is now
`force-dynamic` with a six-hour CDN header (`next.config.js`) so it rolls over and shows the winner (read from RiftCompare's
`/api/giveaway/winners`, chosen name only) without a deploy. Never show an address, email or real name there.

Revision, same day (owner, 2026-12-03): this site runs NO next giveaway (it is not doing well). `GIVEAWAY_ROUNDS` holds only the December round, so
the page keeps showing its winner and the timeline after the close, and `nextGiveaway()` is null. RiftCompare still draws and runs the claim flow.

## 2026-12-03: The Premium trial copy is gone (owner)

Owner, 3 Dec: the Premium card trial converted badly and the free week / 3-day pass already give a taste, so it is off network-wide. RiftCompare's checkout (which this site's Premium panel opens) now charges the plan at once (TCGEmpire, `PREMIUM_TRIAL_DAYS` = 0), so every "14 days free", "Start free trial" and "not charged until day 15" line here is replaced by plain Premium copy (US$4.99 a month or US$39.99 a year, cancel any time). Trials already running are unchanged. Merge with the TCGEmpire change so the copy and the checkout agree.

## 2026-12-03: Advanced filters are Premium (owner), visible and padlocked

Owner: make the advanced filters users asked for Premium on every site so people have a reason to buy. On the list pages' bar (`ListControls.tsx`) three things are Premium's: the **% under market** sort, new **10%+ / 20%+ under market** floors, and **Save this view** (up to 8 filter hashes per page, kept in this browser). Rules, all pinned by `tests/feature-lock.test.ts`:

- **Visible, never hidden.** A free or signed-out visitor sees each control with a padlock; pressing it opens an in-place prompt (`LockedHint`: what it is, US$4.99 a month or US$39.99 a year, "See Premium" or "Sign in or get Premium"). It shows only after a press: no page-load popup, never while typing.
- **Enforced in the effect, not by hiding.** The sort and the floor are ignored unless the browser's membership (`usePremium`) says member, so a shared link with `#sort=under` or `#under=20` does nothing for a free visitor, and works for a member the moment the membership resolves.
- **Free and unchanged:** the cheapest price, every price row and the "% under" figure on a tile, price both ways, newest, most stores, in stock, set, year, price band and the name filter. The membership entitlement is RiftCompare's (US$4.99, 14-day trial path unchanged); the price is not touched.
- **Measured per feature:** `premium_locked_click {feature, signed_in}`; /premium carries the feature (remembered for the tab) in `premium_view`, `premium_trial_click`, `premium_checkout_open`; a visitor who must sign in first carries it as the sign-in `src` so RiftCompare stamps the new account `sister:<site>:<feature>`. Feature names are `under_market` and `saved_views`.
- /premium and its page copy list both features.

Ported from TCG Prices (same bar, YGO Compare's own edition and era filters stay free too). Not gated (free users rely on them to find the cheapest price): every basic sort and filter above.

## 2026-12-03 — Pop-up ads off on every site (owner)

Bill (2026-12-03): "are the pop up ads getting any clicks on our websites? if not then get rid of them as they cause annoyance".
Measured in Vercel Web Analytics and the earnings tags. Since TCGplayer's sale ended (2 Dec 06:00 UTC to 3 Dec 21:00 UTC) the
corner card brought 9 buy clickers across Rift, OP, MTG and Dex together (Rift 0, OP 2, MTG 2, Dex 5) against about 640
buy clickers on those sites; the eBay vs TCGplayer test (from 3 Dec 03:00 UTC) showed the card to about 500 visitors for 5
clicks (1%: TCGplayer arm 3, eBay arm 2), far too few to ever read by 10 Dec. In 30 days, pop-up tags carried 5 TCGplayer
sales (A$52.54, nearly all in the Cyber Weekend sale) and no eBay sale; the deals pop-ups (KaeYoung, Scent, Figure, Compare
Empire, Cam, Motor, Wargame, Wax) and BrickCompare's corner promo send no click event and carried no tagged sale. Threshold:
a pop-up stays only if at least 2 in 100 visitors who see it click, or it earned A$20+ in tagged sales in the last 7 days
outside a sale. None passed, so the switch (`CORNER_CARD_ON` / `DEALS_POPUP_ON` / `PROMO_POP_ON`) is false. The sale bar,
in-page offers and price rows stay. The test ends early with no winner. Turn one back on only for a real sale, and measure it.


## 2026-12-03: Ad placements that get no clicks are switched off (owner)

Bill (2026-12-03): "can we also remove any of the other ads that aren't getting clicks pls", after the pop-ups went the same day.
Measured over 19 Nov to 3 Dec in Vercel Web Analytics (buy_click by placement) and over 30 days in the earnings tags. The banner
pairs, gutter columns, phone docks and strips drew about 1 clicking visitor per 1,000: DexCompare 21 of 20,352 visitors for its
banner pair and 15 for its gutters, MTG Compare 23 of 41,525 and 5, RiftCompare 18 of 6,473 and 4 (dock 3). Their 30-day earnings
across every site were about A$70, most of it in the Cyber Weekend sale; most sites' blocks earned nothing. The bar is the pop-ups'
one: a placement stays only at 2+ clicks per 100 viewers or A$20+ a week outside a sale. None of these passed, so each has an
`*_ON = false` switch at the top of its component (mounts left in place, so turning one back on is one line). What stays: the price
rows with eBay and TCGplayer at the top, the sale bar, the quick view's eBay and TCGplayer pair where it earns (DexCompare: 186
clicking visitors and about A$100 in 30 days), and the heavy-ad test's own placements until it is read on 10 Dec. Ads that stay are
shown to everyone, Premium included.

## 2026-12-04: The offer bar shows only on dated sale days

Owner, 2026-12-04 ("yep lets change it then please"), after the 3 Dec read of the top bar. Over 30 days the bar's paid
TCGplayer button drew about one click per 1,000 visitors (Dex 6 of 9,184 visitors in the sale and 4 of 5,977 after it,
MTG 4 of 4,830 and 1 of 1,914, Rift 4 of 961 and OP 3 of 355 after it). Its tagged earnings were A$0. What the bar was
worth came from sending visitors to the deals pages during the sale (Dex deal pages ~1,100 visitors with 287 buy
clickers, MTG ~950 with 112), and that traffic fell away once the sale ended.

So `offerBarDue` (lib/offer-calendar.ts) now decides whether the bar shows at all. It shows for the site's own event,
on a named sale day (Black Friday, Cyber Monday, Boxing Day), or, on a TCGplayer site, while TCGplayer's Christmas
order-by date is still ahead. Any other day there is no bar. `offerBarPaid` allows the paid button only beside that
order-by date. The TCGplayer sale card (pop-up) is unchanged. This replaces the 28 Nov rule that the bar runs all year.

## 2026-12-05: Paid rows blend in as ordinary price rows

2026-12-05, owner (Bill): paid rows blend in as ordinary price rows at the top; only the Best price tag and a small Ad tag remain; no coloured or larger pinned rows.

The eBay, TCGplayer and Amazon rows keep their place above the stores and wear the store rows' button classes. A paid row is never tinted, and the blue TCGplayer and "Ad" buttons are gone from the table. The "Sponsored" labels on the strips near the table are now "Ad".

2026-12-05, owner (Bill), round 3: the leftover paid buttons match the store rows. The card buy bar, eBay and TCGplayer nudges, eBay callout, sealed quick-buy and the gutter and inline ads use the store button classes with only the small Ad tag. Paid links no longer take eBay blue or the loud green. Arm CSS and "Ad:" aria labels are unchanged.

## 2026-12-07: A plain home hero, no hover sweep, and a header search a phone can use

Owner (6 Dec, on every site: "very simple", one big hero, no hover shine, nothing clunky; 7 Dec: review the non-flagship sites and ship the
major fixes). The lively look of 2026-11-26 keeps its colours (midnight violet and gold), but its moving parts go: the turning summoning
circle and the four floating cards are no longer drawn in the hero (`components/home/Hero.tsx`), and a product plate, a set tile and a way-in
tile no longer tilt or catch a band of light on hover. Their CSS is left unused in the lively-look block.

The header: the search field was 7px wide on a 360px phone and 61px at 1024px. Under 640px it is now a round 44px button until tapped,
then the rest of the row steps aside and it takes the row (the two rules TCG Prices has); Premium steps aside between 1024 and 1280px;
the row's gaps and side padding tighten under 380px so the cart icon fits. `tests/minimal-look.test.ts` pins the hero without art.
No URL, title, h1 or copy changed.

## 2026-12-07: Two posts from this week's demand (Rarity Collection 5, Glorious Victors)

Owner, 7 Dec: publish posts on what is hot now and get them indexed. The Rarity Collection 5 booster box is the most-clicked product
of the week (`data/demand.json`) and had no guide; Glorious Victors released on 4 December. Both are decision posts over live tables
(`{{sealed}}`, `{{price}}`): box, mini box or packs; buy now or wait. Glorious Victors' set facts are the ICv2-reported ones already
in `preorders.ts`; Immortal Phoenix and Maze of Machines carry TCGplayer's listed dates only. Rarity Collection 5 states no contents
or pack counts: we have no source for them here.

## 2026-12-07 — Advertise with us: Bronze, Silver and Gold packages for companies

Owner: "an advertise with us page and tiers for companies ... priced appropriately for pretty much all of our websites ...
connected with Stripe". He approved the prices the same day.

- `/advertise` (in the footer and the sitemap) is the companies' page: this site's real 30-day audience, the one ad format,
  the three packages with their prices, the rules and the questions, with FAQPage, Service and BreadcrumbList data. It
  links no other site of ours.
- This site stores nothing and takes no payment: the forms post to RiftCompare's shared service (as the price alerts do),
  which opens Stripe Checkout, holds the card until the owner approves the ad, and publishes approved ads in a feed.
- `components/advertise/` and `lib/advertise/` are copies of RiftCompare's files (`Specifxx/TCGEmpire`,
  `components/advertise/`, `lib/sister-ads/`): prices and audience numbers change there first, then here. The charge is
  always RiftCompare's price, shown again on Stripe.
- One advertisers' box above the footer (`SponsorAds`), drawn in the browser from that feed, nothing while there are no
  ads: Bronze on browse pages, Silver also on the home page, Gold also on product pages and first. Always labelled Ad,
  never in a price table, never a best price or a deal, never changing store order.

## 2026-12-08: TCGplayer side rails show sealed products, most popular first

Owner, 8 Dec: "for the TCGplayer banner ads can we have it all be sealed products instead of cards? And make it most popular first
at the top for both sides." The live TCGplayer ad is the pair of side rails (`GutterAds.tsx`; the banners and the dock are off). The
layout now passes `sealedRailAds(14)` (`lib/card-ads.ts`): sealed products only (no inserts) with TCGplayer's in-stock row, market
price and a photo, ordered by `rankItems` over `productFacts` (lib/home-demand.ts: page views and buy clicks from data/demand.json
times what a click can earn) with exploration off. The rails deal the ranked tiles alternately (`splitSides`): first top left, second
top right, five a side; no tile is held back for the switched-off banners (`pastBanner` is gone). Links (`/go`, `gutter-tcg`), the
tiny Ad label and the width gate are unchanged; the on-page card strips (`cardAds`) are untouched.

## 2026-12-08: TCGplayer side rails rank by strict popularity

Follow-up to the entry above (owner: "most popular first"): the rails' order is now page views + buy clicks × CLICK_WEIGHT from
data/demand.json, highest first. The home-rank value (price, stock, newness) only breaks ties and orders products nobody has viewed
yet, so a dear or new product no longer jumps a more viewed one.

## 2026-12-08: A phone TCGplayer strip where the side rails don't fit

Owner, 2026-12-08: "TCGplayer earnings have dropped and I think it's because the ads aren't showing on mobile phone. We need to find
a way to show more TCGplayer ads on mobile and deploy immediately." He was right that phones saw none: the side rails (GutterAds) draw
only from 1440px, and the in-page banners and the dock have been off on every width since 2026-12-03. (The 8 Dec Impact read puts most
of the drop on the end of TCGplayer's Black Friday sale; this closes the phone gap either way.)

- Below 1440px the InlineAds mount points (already placed below each page's content: never under a hero, above a price table or beside
  a buy button) draw ONE block, `PhoneTcgAds`: sealed products on TCGplayer, most popular first, up to 8, scrolling sideways. The
  tiles are the rails' own list: the layout computes `sealedRailAds(14)` once and hands it to GutterAds and to `PhoneTcgProvider`,
  so both orders are identical. No new page placement, no eBay, no Amazon, no pop-up, nothing fixed.
- Small "Ad" label, rel sponsored through /go under `<page>-phone-tcg` (`-phone-tcg-all` for Browse), so its clicks read alone.
  The server sends an empty box of its height, hidden from 1440px up by CSS (CLS 0, nothing for crawlers). Kit pages get none.
- READ 22 Dec: phone-tcg clicks per 1,000 narrow visitors against the 3 Dec bar (2 clicks per 100 viewers or A$20 a week). If it
  is under the bar, `PHONE_TCG_ON = false` turns it off. `tests/phone-tcg-ads.test.ts` pins it.

## 2026-12-18: YGO Compare is its own site again (the 9 Dec fold into TCG Prices is undone)

Owner, 18 Dec: "ygocompare was earning us money before - can we please put it back up, but make it run on the dexcompare/mtgcompare
engine with sealed products only." #368 and #369 are reverted: no frozen map, no 301s to tcgprices.app, the card page renders its
product again, and the ops check "Merged into TCG Prices" is gone. The site already runs the Dex / MTG Compare engine's look on its own
data layer, sealed only (2026-11-06), so URLs are the ones it had before 9 Dec; nothing is re-slugged. TCG Prices drops "ygo" from
`SITE.family.merged` in the same change (tcgcompare), and keeps reading this import as its Yu-Gi-Oh! feed.

- The takeover pop-up comes with it (Gundam Compare's port of lib/takeover-kit.ts, the same file): TCGplayer or eBay 50/50, booster
  boxes and cases first (`boxesFirst`), never Amazon, never for Premium (`NoPopupsForPremium`). The heavy "Recommended" pop-up stays
  off while the takeover runs, so a visit never gets two. This site keeps no exchange rates: TCGplayer tiles show US$ outside the US.
- Deploys unchanged: a 12-hour gap for code, the daily price commit always builds, `claude/*` never deploys, no previews.
- Expect little Google traffic at first: impressions fell to ~0 on 10 Nov with the November core update and the domain spent nine days
  redirecting. Visitors come from Reddit, Discord and Instagram under the network's quality rules.

## 2026-12-18: Product link previews show the product photo and the cheapest store price

Owner, 18 Dec: "good link thumbnails for these new websites" (Reddit link posts show only the title and this picture). The product
page's og:image is now `/og/p/<slug>` (MTG Compare's and DexCompare's 2026-12-09 photo card): the product's own photo on a white
plate, the cheapest in-stock US STORE price and that store (never eBay, TCGplayer or Amazon, never converted), and how many US stores
have it in stock; no store in stock draws no price. It is a force-dynamic route with a week of CDN cache, never ISR, so the
2026-11-08 reason for text-only images (photo PNGs billed as ISR writes) does not apply. `card/[slug]/opengraph-image.tsx` is gone so
it cannot override the metadata. A photo that fails draws the text card, held one minute so Reddit's crawler retries.
## 2026-12-18: Boxes and cases everywhere (owner)

Owner, 2026-12-18: "yes we need boxes and cases everywhere please" (plan `/mnt/project-files/strategy/boxes-cases-plan-2026-12-18.md`,
built across the network in one pass; RiftCompare TCGEmpire #1104 holds the reader and the full write-up).

- `src/lib/sealed-rank.ts` (byte copy in every card repo): popular SET first, then case, box, bundle inside the set; only products
  with a live paid price; a case's box count only from its own title (`caseCount`), never guessed.
- The side rails (`sealedRailAds` in `card-ads.ts`) follow it. Search (`/api/search`) also returns `lead`, that set's case and box,
  which the browser puts first for the programme's "on" arm only: one CDN copy for everyone.
- The holdout: `bx-arm` in localStorage, on 80 / hold 20, from Tue 22 Dec to 16 Jan, then hold 5% (`lib/bx-boot.ts`, set in
  `<head>` before paint with the Vercel Analytics queue so on-load events are not dropped). Event `bx` k=<arm>:seen|sealed|buy|paid|case;
  `buy_tier` {k, placement} beside `buy_click`, which is already at Vercel's property cap. `.bx-only` blocks are hidden for the hold arm.
- Read: TCGEmpire `lib/earnings/experiments.ts` line `bx-all` (sequential); remove anything whose paid clicks per visitor fall.

## 2026-12-18: Guide pictures are real product photos; the photo card's helper moves out of its route

Owner, 18 Dec: every guide and blog post shows a real product or card photo as its picture and link preview, never a drawn cover.
`src/content/blog/photos.ts` gives each post one to three TCGplayer product ids (the same as TCG Prices' copies of these guides);
the post page shows them on a white plate, the blog list shows the first, and the first is og:image. The drawn covers in public/blog
are no longer shown. `tests/blog-photos.test.ts` fails a post without photos.

Also: `cheapestStore` moved from `app/og/p/[slug]/route.tsx` to `lib/og-cheapest.ts`. A route file may export only route fields;
`next build` failed its type check on #376 (local typecheck and tests had passed, the build did not). `next build` passes now.

## 2026-12-18 — IndexNow sends the whole sitemap for ten days after the comeback

The owner brought YGO Compare back as its own site on 18 Dec, after nine days of 301s to TCG Prices. Bing had crawled
those redirects, and the daily IndexNow ping sends only about 40 URLs (the hubs, recent sets and guides). Until
`COMEBACK_UNTIL` (2026-12-28) `scripts/indexnow-submit.ts` also sends every URL in the sitemap (941 today), once a day
inside the daily price run, so Bing re-crawls the product pages. No extra job and no extra build. Google already re-read
the sitemap on 18 Dec (Search Console: 941 discovered).

## 2026-12-18: Advertising prices cut to the rate rule (owner: "way too expensive ... around $50 a month")

The copy in `src/lib/advertise/` follows RiftCompare (TCGEmpire DECISIONS.md, same date): Bronze US$1.50 per 1,000 monthly
visits, ending in 9, min US$19 (Silver 2x+1, Gold 3x+2, all nine 40% off); single listing US$19 a week; Store spotlight US$49;
shops may pay on results through their own affiliate programme. Prices only change in RiftCompare first, then here byte-for-byte.

## 2026-12-22: Nothing uninvited floats over the page any more (owner: "I want all the intrusive stuff removed")

After the pop-ups (2026-12-20) and the top banner (2026-12-21), a live check of every site still found cards that open on their own
over the page. Off here behind a hard `false`: the sign-in slide in the corner (`SIGNIN_CORNER_ON`) and the return and leave nudge cards (`RETURN_CARD_ON`, `LEAVE_CARD_ON`). What stays: ads inside the page (price-table rows, in-page rows and
strips), the bottom nav, the product page's buy bar, and alerts or sign-in a visitor asks for. Turn any back on only with the owner.

## 2026-12-22: Written for AI assistants too: the first line is the answer, and three other things the sister sites got today

Owner: "Im starting to realise how important AEO is so we need to focus" and "we need ai agents to come to our websites first before
going directly to the merchant". The other card sites got this on 22 December; YGO Compare was left out by mistake, because an old note
still said it only redirects to TCG Prices. Ported from Lorcana Compare (#407, #408, #410, #412) and TCG Prices (tcgcompare #484 to #498).

- **The first line under the heading.** Free ChatGPT answers mostly from OpenAI's own index: a page's address, its title and about 200
  characters from the heading on. Those characters were a count or a slogan here. The home page, All sealed, each product type, the list of
  sets, every set, the pre-order pages, every product, the movers, the Hot 100, the Deal Finder and the sale pages now open with one
  sentence that holds a price, the store, the country, the day it was read and our name (`lib/answer-lines.ts`, `lib/home-line.ts`,
  `components/AnswerLine.tsx`). It is in the visitor's own market, and the longest of the six lines holds the height, so nothing moves.
  - Only prices the page already shows: never TCGplayer, eBay or Amazon as the store, never converted, never a stale or sold-out row, a
    pre-order only before release. The home and type lines name the product people open most, never "the cheapest box" (that is a mini box or
    a misread listing), and only when a second store asks at most a fifth more. Sale pages name the most wanted deals, not the widest gaps.
  - They say "in US stores" and "store price", not "the cheapest price": on 198 of the 271 US products a store has in stock, TCGplayer or eBay is
    lower, and the product page's big price says so right above the line.
  - A name keeps the edition ("Booster Box [1st Edition]") and drops only its set's words, compared word by word: TCGplayer writes the set
    "The Legend of Blue Eyes White Dragon" and its products "Blue-Eyes".
  - Titles, headings, meta descriptions and links are unchanged (Google's freeze to 25 December).
- **An AI reader that opens a buy link lands on our product page** (`lib/ai-reader.ts`, `app/go/route.ts`). The redirect picks by visitor, and
  the owner chose that on his card ("Yes, send AI readers to our page", 22 December). Readers only: ChatGPT-User, OAI-SearchBot, Claude-User
  and the like. A person, and a browser an assistant drives for one person, still goes to the shop through our campaign. `/go` is
  disallowed in robots.txt and noindex, so no search result changes. To undo it, delete the `isAiReader` line in the route.
- **Pages held back because of Google are held back from Google only** (`lib/robots-meta.ts`, `productListing` and `setListing` in
  `lib/index-asks.ts`). A product needs three stores to be listed since Google's November update; one with two stores said noindex to Bing,
  ChatGPT and Brave as well. 228 products and 67 set pages now say it to Googlebot by name and are open to the rest. Google's own list and
  the sitemap did not move by one page. Under two stores, and pack inserts: still nobody. To undo it, return "nobody" for "not-google".
- **Bing hears about a page when it is live, and again when it says something new** (`scripts/indexnow-submit.ts`, `scripts/wait-release.sh`).
  Every address of the sitemap went out four times a day, changed or not, before the release was built; engines stop listening to that, and new
  words were not on the page yet. Now each page goes once, and again when its first line, its price (5%) or its guide changes. The first runs
  send all of them once more, 1,000 a run, so the ten days after the comeback (above) are covered. The record is `data/state/indexnow.json`; the ops check
  "Bing ping" is amber after three days without an accepted ping.
- **Shops that take or post no orders are no longer the cheapest** (`lib/import/closed-shops.ts`). DexCompare's and MTG Compare's imports
  read each shop's own pages and publish the ones that say so; TCG Prices, WargameCompare and OP Compare read that list already. Five of
  them were here with 74 in-stock rows, and the cheapest or the only store on 16 products. Their rows are written as sold out. A list that is missing or over 72
  hours old closes nobody.
- Not taken over: Lorcana's folded "Questions" block on the product page. "Is it worth it?" says the same from the same data, and the owner
  wants less text on a page, not more.
- Read about 5 January: ChatGPT visitors for each page it opened. Tests: `answer-lines`, `ai-reader`, `robots-meta`, `indexnow`, `closed-shops`.

## 2026-12-22: Another language's print is read from the shop's own page too

TCG Prices and OP Compare found French, German and Italian boxes standing as Europe's cheapest price for the English product, where the title
says nothing and the page does ("Langue : Française"). Same rule here now, in the shop reader (`lib/import/shopify.ts`, `lib/import/match.ts`):

- **The page's own label** ("Sprache: Deutsch", "Lingua: Italiano"), from the page text `products.json` already carries: no extra request.
- **The article number** when every one of a listing's ends in "-FR" or "-DE" (Collector Expert's 2020 Tin, "YGO-TOLM-TIN-DE"). Never "-ES".
- **An option in another language** is dropped before a price is picked. An Italian box with "Italian / Normal" as its only option was read
  as the English one, because a lone option is never added to the title.
- **The end of the title** ("... Booster Display - FR", "... Starter Set - DE", "... DE TCG") and the languages' own names ("Japanse").
- A title or an option that says English outranks all of it. The shop's tags are not read: they were wrong about as often as right.

Tested by reading 167 of our 170 European shops once (three did not answer): 22 sealed listings are refused, every one French, German,
Italian or Japanese, and no English one. Nine of them were rows on our pages, four as the lowest price in Europe: the Retro Pack 2 pack at
€3.90, the Terminal Revenge box at €71.90, the Duel Overload Box at €49.90 and the 2020 Tin at €39.90 (the last three were the only one).
The rule only refuses. None of our 1,348 product names is read as foreign. Undo: `foreignPrint` returns `undefined`.
`tests/foreign-print.test.ts`, `tests/match.test.ts`.

## 2026-12-22: The first line fits in what an assistant keeps, and agrees with the price table

ChatGPT's own index keeps about 200 characters of a page, counted from the heading. On 409 of 1,225 product pages the day came later than that, because the price row and the
product's long name stood before it, and on 196 of 449 set pages the price did. No product page and four set pages are left.

- **Product pages** (`productAnswer`, `lib/answer-lines.ts`): the day, the price and the store come first and the name after them. "Checked by YGO
  Compare on 22 December 2026: $40.99 at Cash Cards Unlimited is the cheapest in-stock price in US stores for Glorious Victors Booster Box [1st Edition]. …" In the HTML the
  line follows the heading; on the page it keeps its place under the price row (`order`). The same words for every reader.
- **TCGplayer is a marketplace in it, never a store.** A store's price answers, with TCGplayer's beside it where that is lower (183 products): the big price
  under the heading is then TCGplayer's. Where no US store has the product (about 700) TCGplayer's price answers and the line says so.
- **Set and pre-order pages** leave the set's name to the heading where saying it twice would push the first price out. With no US store in stock, an
  American reads TCGplayer's market price first, because it is a US price.
- Titles, headings and descriptions are unchanged (title freeze to 25 Dec). `tests/answer-lines.test.ts`.

## 2026-12-22: Prices with their shipping, and a table that agrees with the top of the page

This site came back on 18 December while an old note still said it only redirects, so the passes of 18 to 22 December over the other sites on this
engine skipped it. This brings over the ones that touch prices (Lorcana Compare #400, #402, #405, #417), with one rule added:

- **Delivered totals** (Reddit feedback, 21 December). A store row carries the shipping DexCompare and MTG Compare measured at that store's own checkout
  (`lib/store-shipping.ts`: one item at this price, a range where cities differ, never older than 30 days, never a typed rate). "Price + shipping" is the
  default and "Item price" the other way; the visitor's choice is kept (`lib/ship-mode.ts`). A store whose shipping we don't know ranks after the totals we do
  know. Until now it ranked as if it posted for free.
- **Two shops can be the cheapest, and the table says which is which** (`bestNote`, `lowestItem` in `lib/price-rows.ts`). The big price, the first line and the
  phone's "Cheapest in" block name the lowest ITEM price, because it is the one figure we have for every shop. On 352 of 1,638 product and country pairs
  another shop has the lowest delivered total. There the tag reads "Best price delivered" (or "before shipping" when comparing by item), and the shop the page
  names is marked "Lowest item price". A shop that wins both ways keeps the plain tag. No headline changed.
- **eBay's 75% floor is read against the stores' lowest item price.** An eBay price far under the stores is taken for another product. Measured against the tagged
  store's delivered total, a dear postage made a right eBay price look wrong.
- The quick view puts the first buy button on a phone's first screen, the report form gives the sender a reference, `/embed` shows a product that exists.
- Held until Google's freeze ends (26 December): type lists in release order, and links to the price widgets and the sale pages. Not taken over: the
  folded "Questions" block (above).
- Undo: `shippedOffers` in the product page and the quick view's route returns the offers as they came. Tests: `price-rows`, `store-shipping`, `reports-github`.

## 2026-12-22: Guides right after the products on the home page, on phones too

Bill, 20 December, for every site: "blogs and guides are our biggest lever to get visitors ... I see a lot of sites putting it on the homepage ... I'll take your
recommendation." The other sites got it that day (Lorcana Compare #396); this one was skipped as a redirect. The four newest guides, each with its real product photos
(`components/BlogThumb.tsx`, `content/blog/photos.ts`), now sit under the product shelf and above the ad block, one sideways row on a phone. They were a closed line near
the foot of the page. A Black Friday guide leaves the home page a week after Cyber Monday (`homePosts`, `lib/posts.ts`): its prices to beat are last month's. Products stay
first. Google's freeze to 25 December is kept: the title, the heading, the description and the pages linked to stay as they were (one guide more). `tests/minimal-look.test.ts`,
`tests/shell.test.ts`.

## 2026-12-22: Every release of a type in order, and the last links the other sites on this engine got (shown from 26 December)

The rest of what the passes of 18 to 22 December did elsewhere. It adds links and changes a page template, and Google's freeze runs to the 25th, so nothing of it is drawn before
the 26th: `lib/after-freeze.ts` holds the day, and the pages change by themselves with the first release after it. Until then their HTML is what it was.

- **`/sealed/<type>` lists its releases in order**, newest first, under the products (`lib/type-list.ts`, `components/TypeList.tsx`; Lorcana Compare #387 and #404). "Lorcana
  troves in order" is what people typed to find that site's list, and "structure decks in order" and "every tin" are the same question here. One row a release, not a product:
  a structure deck is filed as a 1st Edition, an Unlimited Edition and a display of each, so 112 products are 60 releases. A row has the release day, the cheapest US store in
  stock and TCGplayer's market price; "from" where a release holds several. Left out: decks filed as boxes, the pack out of a tin, a promo group whose date is not a release.
  Twelve rows show and the older ones open with a tap. Boxes and packs show the newest 60 and point to `/sets`, which has them all. A type with under ten releases has no list.
- **Three questions under it** for the types people ask by name (newest and next, how many we list, which are in stock). The products named as in stock are the ones people
  look at most, never the cheapest: the cheapest of a type is a mini, or a listing we misread. "Collections" and "Decks" are our own filing, so they are never counted.
- **`/tools/deal-finder` links the sale pages in season** (only the sitemap led to them) and **`/about` links the price widgets** at `/embed`.
- `/about` said the stores are "ranked by price only"; since #394 shipping counts where it was measured, and it says so (this one shows at once).
- Not taken over: Lorcana's price table on `/sets` (450 sets here, and the page is a finder) and its MSRP notes: none is sourced here yet.
- Titles, headings, descriptions and the first line are unchanged. Undo: `afterFreeze` returns false. `tests/type-list.test.ts`.

## 2026-12-22: Ads and pop-ups wait for traffic (the traffic gate, late here)

Owner, 19 Dec 2026: "tone it down, the pop-up ads and like even ads in general on our growing websites, until it reaches ... consistently 100 visitors a day ... the usual ads. And
then pop-ups should be like 200 visitors a day consistently." The other growing sites got it that day (Gundam Compare #392). This site was left out as a redirect, so phones
still had a TCGplayer strip under the products, the one ad block that was on.

- **The switch.** RiftCompare's daily job (TCGEmpire `traffic-gates.yml`) reads each growing site's visitors and publishes on or off per site, no counts, to its `traffic-gates` branch.
  This repo reads it once per build (`traffic-gate.cjs`, `next.config.js`); `lib/traffic-gate.ts` gives `ADS_ON` and `POPUPS_ON`, falling back to the committed
  `lib/traffic-gate.json` (off). `ygo` was added to the job the same day.
- **Every ad block and pop-up carries it** (`&& ADS_ON`, `&& POPUPS_ON`; `tests/traffic-gate.test.ts`). It only turns things off: a switch that is false stays false. The paid rows of a
  price table, the quick view's eBay tiles, buy buttons and Premium are not ads here and are never switched.
- **No tiles in the page while the gate is shut** (`pageAds`, `pageRailAds` in `lib/card-ads.ts`). The strips' product lists sat in every page's HTML for blocks nobody saw: 37 to
  50 KB, more than a quarter of `/about` and `/preorders`.
- The site switches on by itself at the first build after it passes a line. Never hand-edit the JSON to force ads on.

## 2026-12-22: A release's page says who has it in stock, and emails you the day it is (shown from 26 December)

The launch board and launch alert the other card sites got on 21 December (Gundam Compare #397, Lorcana Compare #398), for Immortal Phoenix on 29 January. They change a page
template, so `lib/after-freeze.ts` holds them until the 26th with the rest.

- **The board** (`components/LaunchBoard.tsx`, `lib/launch.ts`), once a release is out and for as long as its page lives (45 days): for each of its products, the stores in your
  market that have it, the ones that sold out and the cheapest store. Stores only. Every market lists the same products, so changing country moves nothing on the page.
- **The alert** (`components/LaunchAlert.tsx`): one email, the day it is in stock in your market. It is a back-in-stock watch on RiftCompare's shared alert service for the feed item
  `launch:<set>`, which `/alert-feed.json` carries only once the release is out, and only from offers that ship now: a pre-order never fires it. Signed in, there is no address to type.
- **Three things differ from the other sites.** A release without a booster box (a structure deck) waits for its own product; there the alert promised a box. The alert is not offered
  in a market that has it in stock, where it would fire the next morning. No MSRP column and no line saying we have none.
- The page's link to the set reads "set page" from the 26th: it said "card list", and there are no cards here.
- The two blocks write the country in two letters ("the day US stores have it"): a longer name took a second line, and the page under it jumped when the visitor's country was read.
- **`/search` leads to `/sealed`** and its words are searched there (it was a 404 that assistants guess). Glorious Victors' page no longer says stores are "taking pre-orders": it came out on
  4 December. These two show at once.
- Undo: `afterFreeze` returns false. `tests/launch.test.ts`.

## 2026-12-22: A pre-order is not "in stock"

Before a set is out, its product pages said "1 store in stock", "8 in-stock listings worldwide" and "In stock as of today" beside a Pre-order tag, and told Google `InStock`. On a phone the
tag is hidden, so nothing said it was a pre-order. The rule is TCG Prices' (`lib/stock-words.ts`): stores that have it and stores that only take pre-orders are counted apart.

- Price table and quick view: "19 stores in stock · 2 stores taking pre-orders"; a pre-order row reads "Pre-order · checked 5 hours ago".
- Product page: "19 in-stock listings and 2 pre-order listings worldwide". Its Product markup says `PreOrder` when nothing ships yet, and a cheaper pre-order never sets the price of an `InStock` range.
- A set page before release says "Cheapest pre-order in United States"; after it, a pre-order row says so. The share picture counts "US stores taking pre-orders".
- Which price is lowest, the rows' order and the alerts are unchanged. `tests/stock-words.test.ts`.

## 2026-12-22: A shop whose pre-orders have closed is not taking pre-orders

"Is it worth it?" on a product page counts the stores that take pre-orders. It counted every row with the pre-order mark, sold out or not. On 5 of the 9 products that only have pre-orders the count was too high: HERO Force said 11 stores, and 9 take them.

- `openness` (`lib/buyer-read.ts`): a store has it, takes pre-orders today, or is sold out, and a closed pre-order is sold out. A shop with an open and a closed row counts as open.
- The price table already counted this way, so the two agree now. `tests/buyer-read.test.ts`.

## 2026-12-22: A single card is not the structure deck it comes in, in every store

The checks for a single card under a sealed product's name (`looksLikeCard`, and the stranger words in a singles store) missed a card in a shop that sells both, and a card whose
edition stands behind the bracket. Read over all 8,182 real titles the import takes for sealed product: 39 are something else, and 2 of 937 lowest prices were wrong.

- "Cyber Phoenix [Structure Deck: Cyber Dragon Revolution] Unlimited" (A$0.10) was Australia's cheapest Cyber Dragon Revolution deck. `looksSealed` now reads the edition behind the
  bracket too: a name, then its set in brackets, is the card.
- "Frightfur Daredevil - Duelist Pack: Dimensional Guardians" (US$10) was the only US price on that pack. The import knows every card's name, and a title that opens with one is that card
  (`src/lib/import/stray.ts`, the same file as on Gundam, Lorcana and Cyberpunk Compare: change it in all of them). It also refuses sleeves, bricks, box breaks, tickets, combos, one pack
  sold on the box's page and "in store only".
- Ten shops' "Legend of Blue-Eyes White Dragon 25th Anniversary Booster Pack" was matched to the Anniversary Pack. It opens with a card's name, so it is left out.
- A product named after its card stays: "Obelisk the Tormentor Unlimited Edition Egyptian God Deck".
- It only refuses. The import's log says how many each store lost. `tests/stray.test.ts`, `tests/match.test.ts`. Undo: the `strayListing` block in `scripts/import-all.ts`.

## 2026-12-23: The home page's link picture shows real boxes

Reddit, Discord, X and WhatsApp show this picture with a link to the home page and with every page that has no picture of its own. It was a drawing of two card backs and said "Cards, 1st Editions & booster boxes", though the site is sealed only. It now shows three booster boxes, a collection box and a deck on a white shelf (owner, 2026-12-18: a real product photo, never a drawn cover).

- One fixed file, not drawn on request (owner, 2026-10-14). `docs/share-image/` in the tcgcompare repo draws it for all seven sites on this engine; its README says how to draw it again when these boxes are no longer the newest.
- No price on it. The store count is rounded well down: 378 stores have a product in stock today and it says "over 300".
- `tests/home-picture.test.ts`: both files are the same picture, at the declared size, under the 600 KB WhatsApp shows.

## 2026-12-22: The price charts forget the prices that were never this product's

The chart's "Low" still remembered what today's fixes took out: US$7.95, the price of one deck, as the low of a US$74 display of Legend of the Crystal Beasts decks, a US$9 single card as the low of a US$25 tin, German boxes in Europe,
shops that post no orders. With the right price back it read as a rise that never happened.

- **Every day since 15 November was worked out again from that day's own saved prices** (`data/public/prices` in git), without the listings today's rules refuse and without the shops that post nothing (here Gamers Gauntlet,
  Cosmic Games, Larry's Game Store and Balance Gaming), whose past prices TCG Prices, DexCompare and MTG Compare dropped the same day. 930 product-days in 44 charts, each one read; 821 of them are the closed shops'. A day changed
  only where the record still said the wrong price.
- A past listing that no shop has today was judged by its address: a card's name or number, or a language ("-ita", "-fr", "deutsche"), 74 in all, each one read.
- **Nothing is filled in.** Every new price is one a shop showed that day; where no other shop had the product in stock the line has a gap. 24 charts had held only such prices and show TCGplayer's line alone.
- `data/` belongs to the import and is never edited by hand. This was a script, run once, merged while no import was going. The next import carries on from the corrected record. To take it back, revert the pull request.

## 2026-12-22: The daily list of closed shops is read too

The import read only DexCompare's and MTG Compare's own lists of shops nobody can order from, so a shop neither of them reads was still believed here: Battleground Gaming (its shop is closed for a new website) held three of the UK's lowest prices.

- RiftCompare's daily job opens the home page and the shipping policy of every shop on every card site and publishes the ones that say it (`TCGEmpire` `scripts/closed-shops.ts`, branch `closed-shops`). `loadClosedShops`
  (`lib/import/closed-shops.ts`) now reads that list as well. Battleground Gaming and Dragon Egg Games are sold out here from the next import: 11 rows.
- Same rules as before: only the shop's own words count, an entry over 72 hours old is forgotten, a list that cannot be read closes nobody. A shop that posts sealed product all the same is not on it for us (`posts`).
- `tests/closed-shops.test.ts`. Undo: the last `try` block in `loadClosedShops`.

## 2026-12-23: An eBay title is read whole

The eBay row opens every price table, so its listing has to be this sealed product, whole and undamaged. TCG Prices wrote these
rules on 22 December; here they are read against this site's own catalogue. Every saved row they doubt was read by eye, and so were
the accepted ones whose title says more than the name.

- **322 of 2,011 saved rows were not the product.** 41 titles never name Yu-Gi-Oh!, and nearly all of those are another game: One Piece,
  Naruto, Pokémon, Dragon Ball, Star Wars, Force of Will and My Hero Academia packs stood on the pages of Tournament Packs, Premium
  Packs and starter sets, because the search carries no game word and those names are made of common ones. The rest: a part of the
  product (the pack out of a tin, a poster, a booklet), an opened or "complete" deck, the other print run (1st Edition for Unlimited),
  several copies, another set of the same series, damage.
- **What is refused** (`lib/import/ebay-title.ts`, the same file on the four single-game card sites): a part of the product, an opened, damaged or
  demo copy, a warning to read on, several copies, another year, volume, edition or finish, and a title that names another product or
  another set of the catalogue better than this one. A title that never names the game has to be the product's name and nothing else.
  The rules can only refuse. Counting how many of a name's words a title says is gone where the catalogue's names are loaded: it let
  other products through and turned right listings away.
- `SITE.ebay.titles`: the other spellings of the game's name, "SE" for Special Edition, "Mega Pack" as a product of its own beside the
  tin it comes in, and "Wave", which sellers leave out.
- Three right listings are lost to the rule for titles that name no game. Accepted: their pages show the eBay search.
- **The price is held to the shops** (`ebayBand`, `lib/import/sanity.ts`): where five or more shops have the product in stock, an eBay
  price under three quarters of the cheapest of them and of TCGplayer's market, or over 1.75 times their median and 1.5 times
  TCGplayer's market (and US$8 of postage), is passed over for the next listing. Eight of today's good titles are outside it, six of them single packs in Canada at three to seven times what the shops ask.
- **Same number of eBay calls.** One call now reads the 50 cheapest listings instead of 25, and skips those eBay itself files as used,
  opened or graded.
- A saved row that fails leaves at the next import without a call, and the row is then the tagged eBay search again.
- After changing a rule run `npx tsx scripts/ebay-title-audit.ts --pairs` and read what it prints by eye.
- `tests/ebay-title.test.ts` (real titles), `tests/sanity.test.ts`. Undo: `listingMatches` without the `refusedTitle` line and without the
  line under it, `searchLowest` without its band.

## 2026-12-23: The sale pages and the price report open with their answer, and never with a deal TCGplayer beats

ChatGPT's index keeps a page's title and about 200 characters counted from its heading. Most of this site's lists have opened with a price
since the 22nd; the Black Friday, Cyber Monday and price report pages still said how they work. Their line comes from the same place
(`lib/home-line.ts`, `lib/answer-lines.ts`), and the sentence that stood there got shorter, so no page grew:

- **`/black-friday`, `/cyber-monday`**: the deal people want most in up to three countries. `saleDealRows` keeps those in the list whatever
  their percentage.
- **`/price-report`**: the booster box people want most, then how often a US store beats TCGplayer's market price (`beatsAnswer`).

Two rules for every deal a first line names, the same as on TCG Prices and Lorcana Compare:

- **TCGplayer's own row must not ask less.** The January page opened with Glorious Victors at US$40.99, "37% under the store median", while
  TCGplayer's row on that product's page said US$31.32.
- **A second store must ask about the same** (`backedLow`: at most a fifth more). The home page and the type pages had this rule already.

A sentence says the game's name once (`again`). The Deal Finder no longer offers a choice between cards and sealed: there are no cards here.

`tests/answer-lines.test.ts`. Undo a page: take its `AnswerParts` or `AnswerLine` off; a rule: `worthNaming` in `lib/home-line.ts`.

## 2026-12-23: No deal where TCGplayer asks less

33 of the 57 US rows on the Black Friday page, and 11 of the Deal Finder's 63, were "deals" on a box that TCGplayer itself sells for over 5% less (Burst of Destiny: US$59.95 at a shop, US$27.76 on TCGplayer). They were real shop prices, well under the other shops or under TCGplayer's average of recent sales, and still nothing a buyer should be sent to first.

- **When a row leaves.** TCGplayer's own row, which stands in the same price table one tap away, asks over 5% less (`tcgplayerBeats` in `lib/data.ts`). Inside a twentieth the two are the same price: a one-cent difference is no reason to hide a shop. The US only: TCGplayer sells in US dollars, and prices are never converted.
- **Rows only leave.** The shop is not swapped for TCGplayer's row: a paid row is never called the cheapest, and these are lists of what shops ask. 27 US rows remain on /black-friday.
- **Where it holds:** every sale page's list, the seasonal pages' tables, the Deal Finder, the home page's deals and the deals in the alert feed. The pages say so under "How we calculate".
- **A box left up as a pre-order after release day no longer hides the real price.** The list's one row per product took the cheapest listing, pre-order or not; it now takes a pre-order only where no shop has the box in hand (`cheapestStoreOffer`).
- **The first line stays stricter:** it names a deal only when TCGplayer asks nothing less at all (`worthNaming` in `lib/home-line.ts`).

`tests/no-deal-tcgplayer-beats.test.ts`. Undo: `tcgplayerBeats` returns false.

## 2026-12-23: Boxing Day sales take over from Christmas Eve

The owner, 23 Dec: "We need to start re theming the site for boxing day", "I don't think any of the Christmas theme is going to
convert to any money as none will be buying at this time", "We want to leverage as much boxing day promotions as possible".

- **The sale calendar (`lib/offer-calendar.ts`, the same file on every site):** `boxingDay` now runs 24 to 26 December in the
  visitor's own time (Amazon AU and many AU and UK shops open their Boxing Day sale on Christmas Eve), labelled "Boxing Day
  sales"; 27 to 31 December is "Boxing Week" (`afterChristmas`). The bar under the header (`OFFER_BAR_PHASES`) now shows on
  Boxing Day, through Boxing Week and in the January sales' first week (`newYear`, 1 to 7 January), still without the paid button.
  On a site with a Boxing Day page the bar links it on Boxing Day too (`hrefs.boxingDay`).
- **The Christmas look ends on 23 December** (`lib/season.ts`): the hat, the red and green line and the gift card go on Christmas
  Eve, three days early. No palette, snow or new decoration replaces them: the winter look test (wt1, 21 Dec) lost buy clicks.
- Copy says only what is true: Boxing Day sales, our own prices today, TCGplayer's standing offer. No invented discount.
- Undo: `if (d >= 24 && d <= 26)` back to `d === 26`, `OFFER_BAR_PHASES` back to the three sale days, the Christmas window back to
  26 December. Pinned by `tests/offer-calendar.test.ts` and the season tests.

## 2026-12-23: The header fits phones and tablets, and its search shows what you type

Tapping the search on a phone emptied the header and hung the field over the strip below, its right end off the screen. A tablet's search was a
50px box.

- **While the search is typed in, below 1024px, nothing else is in the row** (`globals.css`, `.page:has(.hdr-search input:focus)`), as on TCG
  Prices and DexCompare. The search box must stay a direct child of the header's `.page` row, or the rule does nothing.
- **The site's name beside the logo shows from 900px**; under that the search has its room. Under 380px the row's gaps are halved.
- A new item in the header is measured at 344, 360, 640, 768 and 900px, with and without the shortlist: nothing may lie over its neighbour or
  pass the right edge. Pinned by `tests/header-search.test.ts`.

## 2026-12-23: The sale pages fit a phone, your own country first

The bar on the home page leads to /boxing-day from 24 to 31 December and to /january-sales in the new year. On a phone those pages were tables
520 px wide: the store and the saving lay beyond the screen's edge, and in the UK section the price was cut in half. Ported from TCG Prices
(tcgcompare #525).

- **One row a deal** (`components/SaleRows.tsx`), the same on a phone and a computer: photo, name, store, "middle of 8 stores: £114.50", the
  price and how far under it is. A row opens the product's page, where every store stands.
- **The visitor's own country first** (`components/YourCountryFirst.tsx`). The page is one file for everyone and began with Australia for all.
  A small script marks the visitor's country while the page is still being read and CSS puts that part on top, so nothing moves; the words
  keep their order for search engines. The rule (a link's `?m=UK`, the saved choice, the time zone) is `lib/visitor-market.ts`, which the
  header's market button now uses too. A country with nothing to list is one line at the end.
- **What people open most, first**, 24 a country (`rankBy`), instead of the widest gap in money.
- **Nothing that is not out yet.** One of the eleven rows "under TCGplayer" was the Immortal Phoenix Booster Box, out on 29 January, on a page that says every price is in stock.

`tests/sale-rows.test.ts`, `tests/visitor-market.test.ts`.

## 2026-12-24: eBay titles, read again a day after the rules

The 209 rows found since the title rules of 23 December were read by eye; four were not the product. Rules for them in `src/lib/import/ebay-title.ts`,
with the real titles in `tests/ebay-title.test.ts`; over all 1,814 saved rows they refuse those four and no other.

- **Two words run together:** "DUELISTPACK JADEN YUKI 2" stood on the first Jaden Yuki pack's page.
- **The first and the second sold at once:** "Ghosts from the Past 1 + 2nd Haunting Mini Box".
- **The print run is a page of its own:** a title that says Unlimited belongs to the "[Unlimited Edition]" page where there is one (Dark Saviors box,
  Dragons of Legend pack), and a title that says no print run belongs to the page whose name says none.
- From TCG Prices the same day: "RIP LIVE ONLY", a broken seal or tape, and a count in front of the game's name ("8 Yu-Gi-Oh Star Pack …").

## 2026-12-25: The full-screen hero and scroll motion

Owner, 25 Dec: "I like the old hero was better, where it's just one massive screen, and it filled up the entire screen. And I want
more scroll animations ... whilst keeping our ads there as well". Ported from TCG Prices (its DECISIONS.md, same day). It replaces
the plain short hero of 7 Dec.

- The hero fills the window under the header. Same h1, sentence, search and pill; under them a hand of up to five real products, the
  most opened ones with their cheapest price in the visitor's market (`lib/hero-hand.ts`), fanned out by the scroll, and the ways in
  as one bar at its foot. The market buttons stay under the search. The hero's old glow, star field and unused floating-card styles are deleted.
- One block at the end of `globals.css`, `show:start ... show:end`: violet, blue and gold light behind the hero and, softer, behind the top of every
  other page; rows, tiles, guides and price tables settle into place as they come into view. CSS scroll timelines only: no script,
  transforms only, never opacity, so nothing is ever hidden. Reduced motion turns all of it off. Delete the block to undo the look.
- Unchanged: URLs, titles, h1, h2 outline, JSON-LD, ads and paid rows.

## 2026-12-25: Bronze, Silver, Gold and Diamond, and a Premium drop-down (owner)

Bill, 25 Dec 2026: "It should be bronze. Bronze is free tier. Bronze, silver, gold, and then diamond ... diamond is the LGS functionality, and it
should be quite a lot more expensive", "silver should start at our lowest price currently", "a drop-down menu of premium ... for all of our websites".

- **Plans.** Silver is what Premium was (US$4.99 a month or 39.99 a year, 5.99 / 49.99 for new subscribers from 1 January 2027); Gold US$9.99 / 79.99;
  Diamond, for game stores, US$79.99 / 799.99. The shared account at RiftCompare bills them; a member keeps what they pay for. Passes give Silver.
- **/premium** is the shared plan page (`components/plans/`, the same files on every site; `lib/plan-config.ts` is this site's own words).
- **Eleven tools** at `/premium/<tool>` (noindex): Movers Board, Momentum Score, Steady Climbers, Budget Risers, Vanishing Stock, Price Gaps, Floor
  Finder, Set Heat, Store Match-up (Gold), Store Pricing Report, Stock Gaps (Diamond). Everyone sees the first five rows.
- **Data: independent stores' own prices only.** TCGplayer's, eBay's and Amazon's terms do not allow a paid tool built on their data, so their rows
  never reach these files (`NOT_A_STORE`, `tests/gold.test.ts`). `scripts/gold.ts` folds each price update into `data/state/store-history.json` and
  writes `data/public/gold-<MARKET>.json`. The history was seeded from `data/store-lows/` (prices from 16 November) and from the price files in git
  (store counts since mid December). The ops check "Premium tool files" is red when they are over four days old.
- **The header and the phone menu** carry the Premium drop-down with every tool. The cheapest price and every price row stay free.

## 2026-12-25: a TCGplayer price stays in US$ in every region (owner)

Owner: "even let's say if rifcompare is in Australian mode ... you can only buy it in USD and it ships to Australia. We should keep the
USD there. Like we should indicate it like in the native currency." TCGplayer's ad tiles (rails, inline block, phone strips, dock,
takeover, deals bubble) show the US$ price TCGplayer charges, written "US$" outside the US, and say so in the block's note. This reverses
the ≈ conversion of 2026-12-10 (his earlier ask); a price in a currency the shop does not charge is not a price anyone pays. The history
chart's TCGplayer line is still converted, and labelled so: two currencies cannot share one axis. `tests/ad-native-currency.test.ts`.

## 2026-12-25: The sitemap offers fewer, better pages with true dates (owner: "completely redesign the way we get SEO"; "make sure we redesign the other sites too")

- **Pages for shops, partners and lawyers are not offered** (contact, creators, widgets, embed, advertise, list your store, legal), nor the Black
  Friday and Cyber Monday pages outside 1 October to 7 December. They stay live, linked and allowed. One list: `lib/sitemap-rules.ts`,
  `tests/sitemap-rules.test.ts`.
- **A date is the day something changed.** Every address said "changed today", which teaches Google to ignore the date. A product carries the
  day its price last moved (`productLastmod`), a set, pre-order or type page its newest product's, a list rebuilt from the day's prices the
  import's time, and anything with no recorded change no date at all.

## The sign-in page: a pale, drawn panel and a Google button that is there from the start (2026-12-25)

Owner: "I hate the block on the left where it's just one solid color … it should be a lighter color … even in like dark mode". The panel beside the sign-in form is pale in both themes, with drawings (`JoinArt.tsx`: sealed boxes, cards, an alert envelope) on layered washes of colour; its palette is the `--join-*` list in the `join:start … join:end` block at the end of globals.css. Never one flat colour, never red. On a phone the form comes first and the panel after it.

Owner: "continue with Google always takes a couple milliseconds longer to load … it needs to be the same size". Google's script draws its button inside an iframe, late and at most 400px wide. So our own "Continue with Google" link, the same size as Discord's, is in the page from the start and works by itself (the redirect sign-in); once Google's in-page button has loaded it is laid over the link at the same size (`GoogleLayer.tsx`), and nothing moves. `tests/signin-page.test.ts`.

## The product lists: the photo is the tile (2026-12-25)

Owner: "the other pages can be designed so it's much nicer … probably a better one for SEO as well … we got to redesign all the other pages". On
the sealed, type, set and sets pages: a product is its photo on a lit plate, no box around the plate, and the plate's floor takes the colour of the
product's shape (`shapeOf`, `components/list/TypeArt.tsx`). Product types are pills with a small drawing of the shape (ours, never a maker's box). One
slim bar that stays under the header holds the search, the set and the sort. `WallView` switches between pictures and a price list (CSS from
`html[data-wall]`, remembered in the browser). The sets page shows each game's newest sets as photo tiles and the rest as rows (`list/SetWall.tsx`).
All of the styling is one block in `globals.css`, `wall:start … wall:end`.

Unchanged: every URL, title, h1, h2 and JSON-LD, the ads and their places, the filters and what they do.

## 2026-12-25: Product, set and guide pages: the photo leads

Bill, 25 Dec: "Now we've got to focus on our other pages ... So yeah, we got to redesign all the other pages of our websites now
that we got the homepage right."

- **Product page.** The photo stands on a bright plate with a soft shadow, bigger on phones, and the price is the largest figure.
- **Set page.** The header has no box; the set's own products are fanned beside its title when three have a photo. The quick-buy rows
  carry larger photos.
- **Guide page.** Its product photos sit on a light gradient instead of a grey box.
- **Unchanged:** addresses, titles, headings, structured data, price tables, paid rows and their order, ads.
- Styles are one block, `stage:start ... stage:end`, near the end of `globals.css`.

## 2026-12-25: /premium is a member's dashboard (owner)

Owner: "for users who are already premium ... Can we design the premium dashboard a bit better? And like when they click premium, they
immediately enter the dashboard, and then within the dashboard, they have the option to like change the plan as well."

- **A member's /premium is their home** (`components/plans/MemberHome.tsx`, the same file on every site): their plan and its next date, four
  counts and a board from today's Gold file, their own watches, and every tool their plan opens. A visitor and a free member still see the plans.
- **Premium goes straight there.** In the header the word is a link for a member (hovering still opens the list of tools); the phone menu
  opens with "Premium dashboard".
- **"Change plan" opens the plans in place.** Up to Gold, over to yearly, down from Gold to Silver, and keeping a plan that is set to end all
  happen on the subscription the member already has, behind a second press that says what happens to the money. Never a second checkout.
  RiftCompare's `/api/sister-premium/plan` does the step and says which steps are open; a step it does not offer is not shown.
- A Silver member sees the free top rows of the Gold tools, labelled so. Only shops' own prices and shop counts, as in the tools.


## 2026-12-26: One lost script file no longer blanks the page

Google's live test of a DexCompare page (same Next.js version, 25 Dec) came out as an empty `<body>`: two script files did not load and React
wiped the page the server had sent. Broken on purpose, 19 of 26 files blanked a YGO Compare page and 11 of 15 a FigureCompare one.
`src/lib/keep-page.ts`, an inline script first in `<head>`, keeps the page as sent when a `/_next/` script fails and puts it back if it is wiped.
Every browser gets the same; it does nothing while nothing fails. Not proven to be why Google leaves pages out. `tests/keep-page.test.ts`.

## 2026-12-26: the Premium button on a phone

Owner: "the premium button on mobile is still a bit glitchy". Tapped on every site in an iPhone browser. Rules that came out of it:

- **An open menu survives a small scroll.** It used to shut after 3px, which is a thumb resting on the screen. It shuts after 80px of page scroll, a tap outside, Escape or a second tap on the button.
- **On a phone the menu is a sheet from the header to the foot of the screen.** Its own list scrolls, never the page under it, and "See Premium plans" stays in reach above any bottom bar.
- **A star button opens the same menu;** it does not jump to the plan page. The button never sits on another control or disappears on a common phone size.
- Check it by tapping and scrolling at 360, 393 and 430px, not from a photo. `tests/premium-menu-phone.test.ts` pins the parts a test can read.

## 2026-12-26 — /boxing-day opens as a poster, with its own link picture (owner)

Owner, 26 Dec: posts must link to "a Boxing Day like landing page … very nice, very cool … very understandable, and very artistic and graphic", and
"the link thumbnail should also mention Boxing Day". The address is unchanged and the day's live deal lists stay under it.

- `components/boxing/` draws it (the same files on every card site; styles in `boxing.css`, imported by the page, never by the component).
  `content/boxing-day.json` holds each product's cheapest in-stock shop, read on the shop's own page on 26 December, beside our lowest price of
  Black Friday weekend. From 27 December 06:00 UTC the site's own lowest price stands in (`withLivePrices`); one far from what we read is left out.
- Never a "was" price, a countdown or a converted price: a higher price says so ("Cheaper on Black Friday").
- `/bd26/link.jpg` is one fixed picture (the open box, "Boxing Day", the site's name) and names no price. The cut-out product photos in
  `public/bd26/` are drawn once for this page, like the other share pictures; product pages still hotlink theirs.

## 2026-12-26: Pre-order pages link to the set's boxes, not a "card list"

The site is sealed only, so the set page a pre-order page links to is its boxes and packs. The link said "card list". It says what is there now.

Same day (owner: "make each thumbnail a different graphic rather than a standard one"): this site's link picture is its own drawing (`public/bd26/link.jpg`), under a new file name so no app keeps the first one. Never reuse another site's.

## 2026-12-28: Filters are all in view on a phone

A RiftCompare visitor on a phone could not get at the card filters ("il est plutôt difficile d'accéder aux différents filtres des cartes en
haut"). Checked on every site at 360 and 390px: the rows of pills over the lists scrolled sideways with a hidden scrollbar, so only two or three of them showed and nothing said there were more (on a mouse, some could not be reached at all). Bill asked for the fix on every site at once.

A row that does not fit now ends in a "More" button that opens all of it, wrapped (`src/components/MoreRow.tsx`); a row that fits has none.
Nothing moves on load, every link stays in the HTML, headings and addresses are unchanged. Not chosen: wrapping every row from the start,
which pushed the products down up to 400px. A new row of pills goes inside `MoreRow` (`tests/filters-in-view.test.ts`).

## 2026-12-26 · The phone header is one row, and Premium is one steady button

Owner: "Premium is still super glitchy on mobile phones and also I don't want two rows for the header. Fix pls".

- The header was already one row on a phone; only the button changes here.
- What glitched: the button was a `<button>` until the account answered, then a wider link in its place, so it moved under the finger
  and a tap in between was lost; and its panel was fixed inside a blurred header, which is the box such a child is placed in.
- `PremiumMenu` is now ONE link for everyone, the same width before and after the account answers (this browser remembers the last
  plan). For a visitor a tap opens the list; a member goes to the dashboard. A tap before the scripts arrive still leads there. The
  list hangs from `<body>` and on a phone is a sheet under the header with its own scroll. `tests/premium-menu-phone.test.ts`.

## 2026-12-27 · Boxing Day look off, and the in-page ad where people decide

The owner, 27 Dec: "boxing day is now over so the sites should now go back to default theme with smarter ad placements".

- **Look:** the Boxing Day and Boxing Week dressing ends on 26 Dec (it was set to run on to 31 Dec, then a January sales bar). The offer bar at the top is gone.
  The `/boxing-day` and January sales pages keep their addresses and plain text links: Reddit posts point at them.
- **Ads, what was wrong:** the side rails and the phone top strip went off on 21 Dec, but the in-page TCGplayer block still hid itself on
  phones (for the top strip) and on wide windows (for the rails). Neither was there, so those visitors had no in-page ad at all.
- **Ads, now:** the block hides only while another TCGplayer block really shows (`phoneTcgHide`). On a product or set page it leads with
  that set's own products and names the set when three or more are from it, else "Popular sealed". One block a page, moved from the very end to
  right after the prices (product) or the products (set). Never above prices or content, never beside a buy button, never floating.
- **Kept off:** the top banner, the side rails and the eBay strips. Tags are unchanged (`<page>-phone-tcg`), so clicks compare by date: before 27 Dec
  against after. No A/B test. Still behind the traffic gate
  (`ADS_ON`): nothing shows until the site has the visitors for it.

## 2026-12-28 · Hidden from Google only: TCG Prices shows it Yu-Gi-Oh!

The owner's card, 28 Dec: "Yes, one site per game" (YGO, SWU, Fab, Gundam cards and release-date product pages hidden from Google only;
links between our sites stop counting; all stay open, and it can be undone). Why: a dozen of our sites carry the same prices of the same
products and mostly link to each other, and Google has taken most of them out whole. That this is the cause is our best reading, not proven.

- **`lib/google-site.ts`:** one switch, `HIDDEN_FROM_GOOGLE`, **on**. When on, every page says noindex to Google by name (`googlebot`) and stays
  open to Bing, ChatGPT and everyone else. It is a meta tag, never a header or robots.txt: Google has to read a page to see it.
- The sitemap keeps its full list: Bing reads it, and Google sees the tag sooner.
- Undo: set the switch to `false`. `tests/google-site.test.ts`.
- **Links between our own sites are `nofollow`** (the footer cluster and `/our-sites`). They look and work the same for people. Rift Compare's change waits for
  February (its release push). Undo: take `nofollow` off again; the tests that pin it say where.

## 2026-12-28 · Premium, quieter (owner)

"i feel like premium has too much now and looks way too flashy. I want it more subtle and the same vibe as mtgstocks". Newer than, and in
place of, the gradients, medals and graphics of 25 Dec. The same change on every site.

- **Header:** plain "Premium" text with a small arrow. The menu is one column of about ten names, a line, then "See Premium plans". The other
  tools are one press away, on the plan page, the dashboard and along the top of every tool.
- **Plan page:** a headline, two lines, the billing switch and four flat cards. Only Gold has a solid button. The full comparison is folded under
  the cards, and the questions are down to four. The art, the photo fan, the ribbon, the medals and "What's inside" are gone.
- **Home page:** one tool, two real rows and two faded ones, one button. No tabs.
- **Dashboard:** a plain heading, and the tools as a list of names.
- **The header's own Premium link** below the menu's width is plain text; its gold pill and star, and the bordered box around "Premium", are gone.
- Plans, prices, what each plan includes, checkout, and every address are unchanged. `tests/premium-quiet.test.ts` keeps the look.

## 2026-12-28 · The quick view opens with eBay's and TCGplayer's listings (owner)

"why did they add listings at the very bottom of the quick view now? They should be at the very, very top of the quick view". His sketch, on
every site; for quick views only it replaces 2026-11-17 (price history below the rows) and 2026-12-22 (eBay tiles under the photo, and
under the rows on a phone).

- **Computer:** left, the photo, the name, one line "Cheapest price $X Store" and TCGplayer's listings; right, eBay's live listings (up to
  eight, about four in view), the price history, then the price rows. **Phone:** the same as one list: photo and cheapest price, eBay, TCGplayer, a
  shorter chart, the rows.
- **What is listed** (`quickViewAds`, `lib/card-ads.ts`): this product's own listing first, then its set's, then the newest sets'. All from the
  day's import; no new eBay call. A TCGplayer tile shows its lowest listing, the figure the table's TCGplayer row shows, always US$.
- A visitor sees their own eBay's listings; with fewer than four, eBay US's follow in US$. A block with nothing to list is not drawn.
- The cheapest line is the row the table crowns (`priceRows().cheapest`), so a US$ price is never compared with another currency.
- Clicks: `quickview-ebay` as before, `quickview-tcgplayer` new. The paid rows in the table are unchanged. `tests/quick-listings.test.ts`.

## 2026-12-28 — The home page's top: ads under the hero, falling cards, one section of moving prices (owner)

The owner, on every site: "let's also move the ad positions to the very, very top … right under the hero", "I like more of like the falling
cards … blur and unblurred kind of effect", "let's bring back the pop-up ads for non-premium users" and "have all of that inside the see
what's moving before you buy". Ported from DexCompare; Gundam, Lorcana, YGO and Cyberpunk Compare share the files.

- **Behind the traffic gate:** today it keeps this site's ads and pop-ups off, so the ads and the panel below are built and nothing of
  them is drawn, fetched or left as a gap. They appear at the first release after the gate opens.
- **Ads** (`HomeAds.tsx`, `HomeAdsKit.tsx`, `lib/home-ad-tiles.ts`): two wide cards right under the hero, TCGplayer (US$ market price) and eBay
  (the import's own listings, else tagged searches with no price), and one product of each inside the hero, a slim strip on a phone. Never
  Amazon, no new eBay call. The browser asks `/api/home-ads` once (CDN, six hours). `from=` home-browse-tcg, home-browse-ebay,
  home-hero-tcg, home-hero-ebay.
- **"Suggested for you"** (`SuggestedForYou.tsx`): every visitor who isn't Premium, never on a visit's first page, no timer, no backdrop, one
  prompt a visit, never over a buy button. `from=` tcg-suggest, ebay-suggest; event `suggest`.
- **Hero:** the hand no longer leaves over what follows it: it opens inside the hero. Eight real cards (`content/hero-cards.ts`, TCGplayer's
  own photos, hotlinked) fall behind the words, three on a phone. CSS only, a still picture under reduced motion. This replaces the
  "no card art" line of November for the hero only; an empty list drops the site's box photos instead.
- **"See what's moving before you buy"** (`HomeMoving.tsx`, `lib/home-moving.ts`): movers, vanishing stock, price gaps, biggest savings, price
  drops, one at a time as the page scrolls, by tap or by keyboard. A board with under three real rows is not drawn; under two boards in a
  market shows the US ones, named as such. The three Gold tools keep two free rows. It replaces the shelf's Deals tab and the
  look inside Premium. The giveaway band is one small sign at the hero's top right.
- Title, description, h1, canonical, JSON-LD and caching are unchanged. `tests/home-ads.test.ts`, `tests/home-moving.test.ts`, `tests/suggest-panel.test.ts`.

## 2026-12-29 · The home page says what we are, and stops lagging on phones (owner)

"I want people to know we are a price comparison website not a store"; "the dynamic home page is quite laggy on phone so make it better".

- **A line above the headline at every width:** "Price comparison site · N stores" (`components/home/CompareTag.tsx`). Above the h1, not after it: assistants
  keep about 200 characters from the h1, and those stay today's price.
- **Every product in the hero says how many stores its price was picked from** ("lowest of 38 stores"; a phone's side cards say "16 stores"), in the visitor's market.
- **Phones and tablets (under 1024px) draw the same picture for less work.** The cards never stop falling, and a photo enlarged six times under a blur
  filter, masks over the stage and floor, the glass bar's backdrop blur and two breathing lights were all drawn again for every frame. Plain
  gradients stand in for them there; the falling cards, their blur-in and the scroll motion stay. A computer is unchanged.
- Measured on a phone screen with a processor slowed four times: Gundam 13 to 60 frames a second at rest and 26 to 42 while scrolling the hero, Rift 10 to 60
  and 22 to 44. Never put a filter, mask or backdrop blur back on the stage under 1024px: `tests/hero-phone.test.ts`.

## 2026-12-29 · The free price file holds independent stores' prices only (owner)

Bill's yes to making the free price files shop prices only, as Dex, MTG and OP Compare did the same day. `/prices.json` used
TCGplayer's price whenever it was the cheapest. People reuse this file on their own sites, and TCGplayer's prices are not ours to hand on.

- The file now takes the cheapest in-stock independent store per market (`storeItems` in `lib/price-api.ts`). A product no store has in
  stock in a market has no price there, and made-up alert items (launch boxes) are out: it lists real products only.
- `/collection` and the profile read a new static `/collection-prices.json` with the prices our product pages show, so a member's total
  does not change. It is for our own pages: not open to other origins and not advertised.
- The alert feed is unchanged. `tests/price-api.test.ts` checks every price in the file against a store's own listing.

## 2026-12-29: the new-year guide, with blocks that move as you scroll (owner)

Bill asked for new-year guides on every site with scroll animations on the posts themselves. Ours: `/blog/when-do-yu-gi-oh-booster-boxes-get-cheaper`. It asks one question our daily record can answer: when in its life is a box cheapest.

- `lib/story.ts` + `styles/story.css`: a photo shelf, a timeline, bars and figures in plain HTML with CSS scroll timelines. No script; every word and
  number is in the page with motion off; only transform and (on a computer) blur move, and reduced motion turns it off. `blog/[slug]/layout.tsx`
  imports the stylesheet, because the tests render the page itself.
- Prices in the text are dated figures from our own daily history, so the comparison stays true when prices move. No forecast.

## 2026-12-29 · "See what's moving" changes calmly, in place (owner)

"the scoll animation that swaps the tabs from deals to movers etc is way too crazy and shifts way too fast and doesnt look modern." The boards
slid sideways, tilted and blurred, one every 480 ms, and a fast scroll played every one of them.

- The boards now lie on one stage that stands still while the page scrolls a stretch below it (38% of a screen a board). One fades into the
  next where it is, over about a second, with a short upward drift; the pictures follow a beat apart. Only opacity and transform move.
- `components/home/use-moving-stage.ts` (the same file on every site that has the section) decides: at least 0.9 s between two changes, none
  while the page is only passing through, straight to the board the scroll rests on. The line under the chosen tab fills with the scroll.
- A tap, an arrow key or a sideways swipe goes straight to a board. Nothing is pinned under reduced motion or where the stage does not fit the
  window (short phones): plain tabs then. Without scripts every board shows. All rows stay real links in the server's HTML.
- On a phone the four products are a list, so a whole board is in sight at once. `tests/home-moving.test.ts`.

## 2026-12-29 · The home page shows what the site does while you scroll, and the search box can be tried with a tap (owner)

"when you scroll down, it visually like shows you like what our website does ... like the price rows and everything in a very, very like very cool
dynamic visual way", and "some suggestions in the search bar for people to click on ... it kind of auto fills it".

- `components/home/PriceStory.tsx`, right after the ads under the hero: one still stage, four steps set by the scroll (`use-moving-stage.ts`). A
  search is typed, the shops' prices arrive, they fall into order with the cheapest on top, then the price line draws. It answers "is this a shop?"
  by showing: you buy from the store, never from us.
- Every figure is real and in the shop's own currency: a product four or more independent shops have in stock today, five of them spread from the
  cheapest up (none over 1.6 times it, so the gap is not flattering), and its recorded daily prices. No eBay, TCGplayer or Amazon price is in it. No
  such product in a market: no section.
- Only opacity and transform move (the line is revealed by a clip). Nothing is pinned under reduced motion or in a window it does not fit: the steps
  are buttons then. The scene is hidden from screen readers; the four steps and the link to all the prices are words in the HTML.
- `components/home/SearchTries.tsx`: up to four searches under the hero's box. A tap types one letter by letter, as keys would, so the box's own list
  opens. It never sends the search. On a phone the box is not focused, because the keyboard would cover the list.
- Counted as `home_moving` `story:step:N`, `story:open` and `story:try:N`. The shared files are the same on every site; `story-site.tsx` and
  `HomeStory.tsx` are each site's own. `tests/price-story.test.ts`.

## 2026-12-29 · The scroll story sits after the ads and the products (owner)

"the scroll through demo should come after and all the ads and everything should still be the main focus on the homepage"

- `HomeStory` moves from right under the hero to below the ads, the moving prices, the product rows and the guides, just above the page's closing
  text and questions. This replaces the place given in the entry above. The story itself and the searches under the search box are unchanged.
- Never put it above an ad, a price row or a product row again. `tests/home-story-place.test.ts`.

## 2026-12-29 · Amazon's API is shared out by buy clicks (owner)

Bill: "We should give the API based on the ratio of buy clicks a site gets." Every site shares one Amazon allowance per country, and
since about 8 December Amazon sizes it by what the API's links sell. The 28 days to 28 December set each site's share of about 3,300
US calls and 1,000 calls in each other country (searches in one import plus price calls in one build). Here: US 30 searches and 10 price calls, 8 and 4 elsewhere (was 0). The product pages can show Amazon's own price again.
The numbers are ceilings: an environment variable can only lower them, and prices, matching and links work as before. This replaces the
splits of 2026-11-19 and later. To change it, take fresh buy-click totals for all sites and change every site together.

## 2026-12-30 · Price charts: 1 and 7 days free, the full history is Premium (owner)

Bill: "for non-premium accounts, they can only see like a 1-day change and a 7-day change. Whereas for premium users, they get the full
price history data. So the site should default to a 7-day change", and a press on 30 days, 3 months or All should "show like, get premium now".

- Every chart opens on 7 days, for members too. 30D, 3M and All are shown with a small padlock; a press opens one quiet line in place with a
  link to `/premium?from=price_history`. It never opens by itself. A range the record cannot fill yet is not offered (3M needs more than 91
  recorded days), and a product with a week or less has nothing locked. Rules: `src/lib/history-access.ts`, `components/premium/HistoryGate.tsx`.
- Pages and the quick view's data are one CDN copy for everyone, so they carry only the last week and the number of recorded days. A member's
  browser asks for the rest from its own CDN-cached route. The lock is on the page, like the Gold tools: the record itself is no secret.
- **The paid ranges draw the shops' own prices only.** TCGplayer's line stays in the free 1 and 7 days: its terms do not let us sell its data.
  A product with no shop price recorded therefore has no locked range.
- Market index charts, a member's own collection chart and guide texts are not changed.

## 2026-12-30 · The item page follows the quick view (owner)

"I want that structure for our item pages as well. Right now we have the best price on the item page. I don't like that ... We don't need to
have that there. Yeah, have the same format, please."

- Left: the photo and the name, TCGplayer's listings, the price alert. Right: eBay's live listings, the price history, then the price rows. A
  block with nothing in it is not drawn. A phone reads one column: product, eBay, TCGplayer, history, alert, rows.
- The best-price box and the jump links are gone. The one-line answer under the name stays (search and AI assistants quote it), with one link
  down to the price rows.
- The listings are the quick view's own blocks and data: no new call to eBay or TCGplayer, never a price row, a rank or "the cheapest".
- Unchanged: addresses, titles, the h1, JSON-LD, the order of the price rows.
- The phone's top buy block is gone from the product page; the bar at the bottom stays.
- `tests/item-page-order.test.ts`.

## 2026-12-30 · Premium opens at once, a dashboard anyone can see, and a 7-day trial (owner)

"if I hover over it, it should have the drop down, yes, but if I click on it, it should take me to the page"; "Let's give people a 7-day trial ...
we can just say like $0 today"; "a premium dashboard that even non-premium users can see ... a really cool scroll animation"; "it just says my
watches. It doesn't have any details there."

- The header's Premium is a plain link to `/premium` for everyone. A mouse over it still shows the list; a visitor's Silver lines there open that
  feature on the dashboard, which says what it does and how to get it.
- `/premium` opens with the trial button, then every feature with its icon, then the scroll show (`components/plans/PremiumShow.tsx`): one feature
  at a time on a still stage, moved by opacity and transform (soft focus on a computer only), drawn plainly under reduced motion. Its figures are the shops' own prices.
- The trial is 7 days, card required, one per person, on Silver and Gold, given by RiftCompare's shared checkout, which also tells us when an
  account has had it. This replaces "no trials" (11 December).
- Locked controls lead straight to `/premium`. The signed-out alerts page says what alerts do, what is free and both ways in. One line about
  Premium follows a set alert (and the deals list, where there is one). No new pop-up.
- The collection is free, so it is no longer sold as a Premium feature. `tests/premium-open.test.ts`.

## 2026-12-30: Premium in the phone menu opens the page

The live check after the Premium release found that on sites whose phone header has no Premium link, pressing "Premium" in the phone menu
still only opened a list. The owner asked for the page ("if I click on it, it should take me to the page"), so the word is now a link to
`/premium` and only the arrow beside it opens the list (`PremiumMenuList`, `tests/premium-menu-phone.test.ts`).

## 2026-12-30: A free day of Premium for coming back (owner)

Bill: "we need a better loyalty system [...] there should be like a progress bar towards like 1 day of premium, and they can claim it".

- One slim row (`components/plans/DayBar.tsx`) shows the points toward a day of Premium, today's check-in and the claim: on the home page under the
  ads, on the account page and on the Premium pages. 28 points is a day (seven check-ins in a row), one a week at most. The rules live with
  the shared account service (TCGEmpire `lib/loyalty.ts`, DECISIONS.md same date); this site only draws them and keeps no balance.
- `DayBar.tsx` and `day-bar.css` are the same file on every site with accounts; only `day-bar-adapter.ts` differs. Change all of them.
- Nothing opens by itself and nothing is checked in without a press. The page is served with the signed-out row, and every state is as tall.
  The answer is kept in the browser for an hour, so it costs at most one request an hour and only for someone signed in. A dot on the
  account link says today's check-in is waiting.
- Points are never given for pressing an eBay, Amazon or TCGplayer link: Amazon's programme bans it and eBay has not approved it.
- `tests/day-bar.test.ts`.

## 2026-12-30 · No page spotlights the best price or the store that has it (owner)

"we should not have like an area saying like just specifically spotlighting the best price, like buy from, like cheapest at this site [...] It should be like
a non-biased price row where you have all the price rows, and we still just have eBay and TCG Play at the very top [...] I think it should be like global
standard."

- Gone everywhere: a box, sticky bar, button, tile line, answer sentence, FAQ answer, share text or link picture that names one store as the cheapest.
- In their place: "From $X · N stores" and a link to the price rows. On a phone the bar at the bottom says "See all prices" and goes to the rows.
- Kept: the rows themselves with the small Best price tag, paid rows on top, lists of deals on several products, carts and basket plans, price alerts.
- Expect fewer one-tap clicks to stores from the release date: the short cuts to one store are gone. It is not a fault.
- `tests/no-price-spotlight.test.ts`.

## 2026-12-30 · The Premium page has one order (owner: "the scroll organisation is messy")

Every feature was told twice before the plans, and the plans started more than six screens down on a computer. The page is now, on every site:

- The offer with the price note; "What Premium does"; the four plans; "Not ready for a plan?" (the ways in without one); "Every feature, by plan" with the
  folded comparison under it; the questions. One heading each, one gap between them.
- The scroll show keeps the list of its features in view and changes only what is inside one still card. One feature leaves before the next arrives, and each
  takes about half a screen of scroll. A screen under 620px high, no scripts or reduced motion: plain cards one under the other.
- `PremiumShow.tsx` and `show.css` are the same files on every site (OP Compare's import differs). `tests/premium-open.test.ts` pins the order.

## 2026-12-30 · eBay's ads get the attention TCGplayer's had (owner)

"Why are we sending triple the buy clicks to TCGPlayer than eBay can we fix that pls - get more eBay ads more attention"

- eBay's row was already first in every price list, and most boxes have an eBay listing, so neither was the cause. What was: TCGplayer's listings came first
  in the home page's ads and the "Suggested for you" panel, and eBay's tiles in the quick view and on product pages had no button.
- Each eBay tile there now shows its name, price and a solid "View on eBay" button (`QuickListings.tsx`).
- eBay comes first in the home page's ads and in "Suggested for you" (`mixStores`, the same file on every card site); the two still take turns.
- No row moved, no price changed, no eBay call was added, and nothing names a cheapest shop. TCGplayer keeps every spot it has: the aim is more eBay
  clicks, not fewer TCGplayer ones. Read both together two weeks after release.
- **The new side rails and the strip under the title carry both shops:** eBay on the left with a solid button, TCGplayer on the right; in the strip they take
  turns, eBay first, and each tile names its shop. Each product shows once, at one shop. eBay's price shows only from a listing our import read in the last 26 hours, else the tile is an eBay search
  with no price (`lib/ebay-turn.ts`). No eBay call added, and the strip keeps its height, so nothing moves.
- `tests/ebay-attention.test.ts`.

## 2026-12-30 · TCGplayer's listings lead every page: down the sides on computers, under the title elsewhere (owner)

"Why are the TCGPlayer ads listings at the bottom of every page. They should be higher up or on the sides." And: "for pages like the homepage where we
already have the ads we should probably put it on the sides."

- **Why they were at the bottom:** on 21 December the side rails and the top banner went off ("too much of us, repels people"), which left only the block
  under each page's content. This entry reverses the rails half of that day; the banner above the title stays gone, and its code with it.
- **Computers with room beside the page: both side rails** are on again, on every page. They stand still (never follow the scroll). On a home page
  they start under the hero and its two shop ads, which already carry the listings there (`lib/use-rail-top.ts`).
- **Narrower (phones, tablets, small laptops): one compact strip right under the page's title** (`TitleAds.tsx`), and no second block below that page's
  content. A set page's strip leads with the set's own products.
- **Item pages on computers:** a smaller photo, so TCGplayer's own listings under it are in the first screen.
- Watch: people leaving after one page, and TCGplayer clicks per 100 visits, against 21-30 December. Undo: `GUTTER_ADS_ON` and `TITLE_ADS_ON`.
- `tests/phone-tcg-ads.test.ts`.

## 2026-12-30 · Our widgets' credit line is our name, nofollow

Google counts a keyword-rich, followed link handed out inside a widget as link spam, and every snippet we gave away had one ("X price on
YGO Compare"). The line under each widget now names only YGO Compare, with `rel="nofollow"`, and so does the store badge. It still brings readers; it no
longer asks search engines for anything. Links worth having come from pages people quote, not from widgets.

## 2026-12-31 · A fast scroll speeds the home page's scroll animations up and skips none (owner)

"if I scroll relatively or moderately fast then it skips a lot of the animations which sucks - it should just speed it up but not skip them".
Measured: even a steady 500 pixels a second showed step 1 and then nothing until the scroll rested, because a passing scroll was kept from
changing anything (2026-12-29) and then went straight to the last. That rule is gone.

- `components/home/use-moving-stage.ts` (the same file on every site): the steps follow the scroll one after another, up or down, none left out.
  When the scroll is quicker than they are, every animation on the stage runs quicker (its playback rate, at most 6 times, no step under 240 ms)
  and is back at its calm pace once it has caught up. A tap still goes straight there; reduced motion is unchanged.
- The stage stands still a little longer (56% of a screen for a step of the story, was 42; 44% for a board of moving prices where there is one,
  was 38), so that a quick scroll has room for all of them.
- The story's search results had been there before the search was typed (the CSS variable they wait for was out of their reach). They now arrive as
  it is typed, and the typing is a fifth quicker.
- Checked at 500 to 5,000 pixels a second, with thumb flicks on a slowed phone and with a wheel: every step shows up to about 1,500 a second and
  on repeated flicks. A single sweep of three or more screens a second can carry the stage off the screen before its last step.
  `tests/price-story.test.ts`.

## 2026-12-31 · Cases first, and a push for items at US$600 and up (owner)

"More booster boxes and cases need buy click links pls. We need to advertise those. Cases first as well. Big ticket items. One case purchase can reach
out entire day target." Then: "we need a big push for big ticket items worth $600+ like cases and try to get the buy_clicks there and users to purchase
those items."

- **One rule for every shop ad** (`lib/case-first.ts`, the same file on every card site): sealed items at US$600 and up lead, then cheaper cases, a box or
  another product between each; anything past US$4,000 waits at the end. The home page's ads show a case in one shop and a box in the other. "Suggested for
  you" and the browse row follow the same order. It replaces "nobody is met by a US$1,000 case first".
- **"Get the sealed case"** (`components/CaseBuy.tsx`): on a box's page and in its quick view, one slim band between the price history and the price rows, with
  a buy button at eBay and one at TCGplayer. Everyone sees it. The same set's case only; each price is that shop's own, in its own currency, or "See price".
  A price per box appears only when the case's own title says how many boxes it holds. Tagged Ad; never a store row, "the cheapest", an alert or the feed.
- Every case's ad tile says "Case" on the photo, because the name under it is cut off and a US$700 case read as a dear box.
- "Booster Display Case" was read as a storage case, so those cases ranked as boxes (`lib/sealed-rank.ts`). Fixed. So is
  the count: "Vol.2 - Booster Box Case" read as two boxes, and the box price came out wrong.
- The import wrote no read time on an eBay price, so the side rails, the strip under the title and this band could never show one here ("See price"). It does now.
- No eBay call was added and no price changed. Read it by `buy_click` / placement `case-buy` and tier `case`, mid-January.
- `tests/case-first.test.ts`, `tests/case-buy.test.ts`.
- **Round two, the same day (owner: "the big push for this shouldn't just be for TCG prices, but for all of our TCG websites"):** "Cases" is a way in under
  the home search and, where three real cases can be bought, the first board of "See what's moving"; the cases list and a set's page open with sealed cases, each
  with its own eBay and TCGplayer button and tag. US$600 and up first, then what most stores have; none past US$4,000; with none to buy, nothing is drawn.

## 2026-12-31 · The collection opens as a binder (owner)

Bill: "for the collection as well, I kind of want it to like, feel like a binder ... You can kind of like click on a button and it opens it as a
binder and like makes it look nice." `/collection` has an "Open my binder" button: a cover that opens, pages that turn by drag, arrow or key, nine card
pockets or four box pockets a page, set tabs, and a card that comes out of its pocket with its links. The list below is unchanged.

- `components/binder/Binder.tsx`, `binder.css` and `lib/binder.ts` are the same files on all 11 card sites with a collection: change every copy. `binderItem` in `components/vault/VaultView.tsx` hands it the list the page already drew;
  the binder fetches and prices nothing of its own.
- It never opens by itself. Motion is transforms only, no blur or mask (they lag phones), and off for reduced motion. The phone's Back button closes it.
- A sheet's `z-index` is React's: a drag must put its own value back, never "", or a sheet let go half way drops under the pile.
- Event `binder_open` (items). `tests/binder.test.ts`.

## 2027-01-01: the side ads are off; the listings lead from under the title (owner)

Owner: "are the ads on the sides doing anything? if not we can get rid of them".
- They were not. From their return on 30 December to 1 January (under two days, over New Year) the side rails took 4 of about 720 computer buy
  clicks on DexCompare, MTG Compare, RiftCompare, OP Compare and TCG Prices together. In two weeks of December they made A$128 on five orders, A$117
  of it one order.
- `GUTTER_ADS_ON` is false on every card site (`components/GutterAds.tsx`). The strip under a page's title (`TitleAds`), eBay and TCGplayer taking
  turns, now shows at every width, where wide windows used to hide it. Home pages keep their hero and browse ads.
- The rail's code stays, unused, so the switch can go back. `tests/phone-tcg-ads.test.ts` pins it off.

## 2027-01-01: The region row is on the phone home page (owner)

Owner: "On mobile phone we should include the region switcher on the home page to pick a region".

- It replaces the phone rule that hid the row (26 November and 21 December, to cut clutter above the products): one line under the
  search, flag and code, every region in view, no second row and no sideways scroll.
- `globals.css` `region-strip` is the same block on every site; the header keeps its own region menu. Nothing changes at 640px and up.
  `tests/phone-region-row.test.ts`.

## 2027-01-01: 20% off the first year of Premium until 10 January (owner)

Owner: "lets give a new year discount for premium".

- 20% off the first 12 months of a new Silver or Gold plan, monthly or yearly, after the free trial. Silver US$4.79 a month or US$39.99 a
  year, Gold US$7.99 or US$63.99, then the normal price. Not Diamond, not passes, not a member's change of plan.
- It ends at midnight US Pacific after 10 January 2027 and switches itself off (`lib/premium-sale.ts`, the same file on every site). Pages
  are stored for hours, so the browser reads the clock (`components/plans/sale.tsx`).
- Why 20%: it brings back last year's yearly price without going under what members who joined before 1 January pay.
- RiftCompare's checkout takes it off for this site, so this must not go live before RiftCompare's. `tests/premium-sale.test.ts`.

## 2027-01-01: The launch alert stands where launch readers land (owner: "yep lets do all of these then")

The offer he answered: a bigger "alert me" sign-up before the 29 January launches, so visitors come back.

- It stood only on the pre-order page, which few visitors open.
- It is now also one slim row, with one email box, on the home page under "See what's moving" (from 45 days before the street date), at the top of a
  guide about a coming set, and on that set's page under its products. Never above the prices, never floating, never a pop-up.
- Same alert, same promise: one email once a store has the box in stock after release, never for a pre-order. From release day the rows go and the
  pre-order page keeps the form.
- `place` on `launch_alert_submit` and `alert_created` says which spot earned the sign-up. Read 15 and 29 January; a spot with none goes.
  `tests/launch.test.ts`.

## 2027-01-01: Silver's next price rise is 1 March 2027, and product pages say what Premium does (owner)

Owner: "lets get more people to pay for premium. Also the prices should have increased by now. Can we schedule the next price increase for
March 2027 please?" He set the month; the figures and the day are ours, and the 1 January rise (to US$5.99 / 49.99) did happen on time.

- From 1 March 2027, 00:00 Sydney, a NEW Silver member pays US$6.99 a month or US$59.99 a year, and a Month Pass is US$7.99 (it must cost more
  than a month of the plan). Gold, Diamond and the other passes stay. Nobody already paying is re-priced.
- It happens by the clock, with no release that day: `lib/plans.ts` (the same file on every site). RiftCompare's checkout charges for this site by the same clock.
- The note about it shows from 1 to 28 February only. Two months of "going up soon" is noise, and January already has the New Year offer.
- Why so few paid: the plan page sells, but hardly anyone saw it (RiftCompare 42, MTG Compare 33, DexCompare 28 visitors in two weeks). Most
  visitors only see a product page, so one quiet line sits under its price rows (`PremiumLine at="item"`). Never above a price, no pop-up, gone
  for a member.
- `premium_press` in Vercel counts a press on any Premium link, with where it was. Google's count misses visitors who refuse its cookies.
- Read two weeks after it goes live: presses, visits to /premium, checkouts. No presses on the line, and it goes. `tests/premium-item-line.test.ts`.

## 2027-01-01: Hidden from Google no longer means hidden from Brave and Claude

Owner, 1 Jan: "we need to capture all of these AEO opportunities". A page held back from Google alone carried
`<meta name="googlebot" content="noindex, follow">`. Brave, one of the indexes Claude answers from, has no sitemap or IndexNow: it meets
pages through its own browser, and that code (`brave/web-discovery-project`) throws away a page when the letters "noindex" stand anywhere
in its `<head>`, without asking which engine they name. Read live the same day: all 15 pages sampled carried it, the home page too.
The tag now says `none`, Google's documented short form of `noindex, nofollow`. Google's answer is the same, the page stays out; the only
difference is that it no longer follows that page's links, and the pages we want in Google are linked from the home page and the
sitemap. Not a header (`X-Robots-Tag: googlebot: noindex`): we could not confirm that Bing reads the name in it. Brave still has to meet
each page, so this opens the door and promises nothing. Undo: write `{ index: false, follow: true }` back.

## 2027-01-01: The March rise is 30%, and it is said now with what waiting costs (owner)

Owner: "we should make this price rise quite significant as well. We should make it like a 30% price rise. ... it's called cost of delay. So people are
more incentivized to pay for something now if there is a cost for the delay", and "maybe we should say like, we'll be increasing the price every 3 months,
every quarter". This replaces the figures and the February start in the entry above.

- From 1 March 2027, 00:00 Sydney, a NEW Silver member pays US$7.79 a month or US$64.99 a year (30% more on both), and a Month Pass is US$8.99 (it must
  cost more than a month of the plan). Gold, Diamond and the other passes stay. Nobody already paying is re-priced.
- The note on the plan page shows from now until that day: today's price, the March price and day, and what waiting costs over a year (US$21.60 on the
  monthly plan). One quiet line, no countdown, no pop-up. Its figures are worked out from the prices (`RISE_HEADLINE`, `RISE_LINE`).
- It says the price for new members goes up every three months. That must stay true: the next rises are due 1 June, 1 September and 1 December 2027, and each
  is set before the one ahead of it happens. If a rise is ever skipped, take the sentence out the same day.

## 2027-01-01: A buy click says whether it was for a case or a box

- `buy_tier` said "other" for every click on this site: it read the kind from the link's `p`, which is a product number here. So nobody could tell
  whether the owner's push for cases (31 December) works, and the boxes and cases holdout never saw a case click.
- `lib/buy-tier.ts` reads it from words: an ad's own, else the product its row links to, else the page's. An ad never counts as the page it sits
  on. When nothing names a product, nothing is claimed.
- Case and box numbers on this site start with the release after this. Never compare them with the days before. `tests/buy-tier.test.ts`.

## 2027-01-02: The free day leads to a plan, and a padlock is one press from the free trial

Bill, 2 Jan 2027: "I like the retention idea ... check in to get like a day of premium. But we also want to try to get more people to pay for
premium because that's our stable source of income ... do everything in our power to, you know, get people to pay for premium."

- **A free day that ends somewhere.** While an earned day or a pass is on, the check-in row names its end and, once today's check-in is done,
  offers "Keep it" with the price after the free days, straight to checkout. When it is over one quiet link stays until the next one opens. The
  member's own Premium page has the same button at its top. Checkout already took these members, with the trial; no page had told them.
- **One press from a padlock.** The offer under a locked chart range starts the free trial itself (`plans/trial-start.tsx`), with "See plans"
  beside it. It used to open /premium, where the same button waited. An account that has had its free days is no longer told "7 days free" there.
- **Nothing more is given away.** The day still takes 28 points, one a week, never for a member on a plan. No pop-up, no email. Presses are
  counted as `nudge:free-day` and `gate:price-history`. `tests/keep-the-day.test.ts`.

## 2027-01-02: TCGplayer first, eBay second, Amazon third (owner)

Owner: "If there was a priority, it would be number 1 TCG Player, number 2 would be eBay, and then number 3 would be Amazon ... make all the
changes you need." This replaces every older "eBay first" and "cheaper of the two on top" rule (27 October, 6 and 17 November, 30 December).

- One order wherever the three sit together: the pinned rows above the shops, the strip under a page's title, the home page's ads, the sealed
  case offer, the "last viewed" bar, the quick view and the item page. The strip and the home ads still take turns; TCGplayer has the first.
- On a phone TCGplayer's listings now come before eBay's in the quick view and on item pages. A computer keeps the two columns (TCGplayer
  left, eBay right).
- The buy button on a list row (set pages and the sealed lists) goes to TCGplayer's own listing when it has the product at a US$ price.
- Unchanged: shop rows stay sorted by price, the Best price tag stays on the real cheapest, paid rows keep their small Ad tag, and no Amazon
  in strips or pop-ups.

## 2027-01-02: Local events near you (/events)

Owner: "we should probably have events on our individual compare websites ... happening like locally within the region".

- One page, `/events`: what local shops run, by region, state and day, with the price, the ticket link and a calendar file, then the big events where the
  organiser has published dates. No page per city or event: those would be thin.
- The list is the shops' own tickets, read once a day for every site by `Specifxx/tcgcompare` (`events.yml`, its `events` branch); this site copies its game's file
  (`scripts/events-sync.ts` to `data/events.json`) and visits no shop. The publisher's event finder is linked, never copied.
- Big events are typed by hand in `src/content/major-events.ts` with the page that says each date. A list over seven days old is hidden.
- `lib/events/kit.ts` and `components/events/` are RiftCompare's, the same on every site but `adapter.tsx` and `look.ts`. The ops checks are on tcgcompare and TCGEmpire.

## 2027-01-02: The search box finds sets and card numbers

Owner, on mydextcg.com's search bar: "if you like search a set or a card number, like the search bar should also still work as well."

- This site lists sealed product, so a card's number ("GD01-001", "LOB-EN001", "SOR 012", "12/204 14") found nothing. Now it finds the set the card is from and that
  set's products (`lib/search-sets.ts`). A set's name or code ("OBF", "sv3") puts a link to the set page first.
- It only adds: a number is read only when the words found no product, a code more than three sets share names none of them, and nothing here touches store matching.
- `lib/card-find.ts` (set names, codes, mistyped words) is the same file on DexCompare, MTG Compare and the sealed card sites; change all of them. `search-sets.ts` is the same on
  the sealed ones. The ideas are common to every card search; the words and the code are ours.
- `tests/card-find.test.ts`, `tests/search-sets.test.ts`.

## 2027-01-02: One MSRP guide, list prices beside today's

From the study of tcgcompare.com (owner: "copy like how the SEO is doing and the strategy around that"): its list-price page per game answers a question people ask by name
("<product> msrp"), and no page here did.

- One guide, one address: a list price for each recent product, the lowest in-stock US shop price beside it, and how far apart they are. New sets are added to
  `src/content/msrp.ts`; never one page per product.
- A list price goes in only when somebody published it for that product (publisher, its distributor or the trade press), with the page it came from. What we work out ourselves
  (24 packs times the pack's price) carries a star. Nothing published: the product is left out, and no other country's price is worked out from the US one.
- `{{msrp:GROUP}}` and `{{msrpcount:GROUP}}` (`lib/msrp-table.ts`, the same file on the sealed card sites) read US shops only: no eBay, TCGplayer or Amazon, and no shop is named.
- `tests/msrp.test.ts`.

## 2027-01-02: A release timeline and a market page

Owner, on cardwatch.net, mydextcg.com, tcgcompare.com and pokeprice.gg: "I want you to implement all of these features in one pass and deploy it in one go."

- **Release calendar as a timeline:** what is coming, month by month, soonest first, with a countdown to the next date and links that jump to a month.
- **`/market`:** the week in one page, counted from our own history: how many products are in stock, how many cost less or more than seven days ago, the sets and the biggest
  moves. A week's change needs two shops on both days; a move over 40% is left out as a listing mistake. It counts and dates, and never says where a price will go. Seven days
  only, because longer history is a member feature. No shop is named as the cheapest.
- `lib/release-timeline.ts`, `lib/market-board.ts`, `lib/market-data.ts` and both pages are the same files on the seven sealed card sites. `tests/market-timeline.test.ts`.

## 2027-01-02: TCGplayer, eBay and Amazon always lead, one "View deal" button

Owner: "even if there isnt any ebay price there should be a link - check on ebay"; "THE TOP THREE ROWS SHOULD BE 1. TCGPLAYER, 2. EBAY, 3. AMAZON - AND IF THERE IS NO
PRICE JUST MAKE THE BUTTON SAY "CHECK ON XXX""; "WE SHOULD STILL HAVE SOME EBAY ADS AND THE EBAY PRICE ROW - JUST NOT USING THE API".

- **Every price table and quick view** opens with the three rows, also with no store in stock and on the pre-order lists. Until now none of the three had a row without a price.
- **Amazon for every sealed product:** the 2026-11-12 rule "no row where Amazon doesn't carry it" (`amazonCarries`) is gone. Its number is still only the API's.
- **One button** (`lib/buy-button.ts`): "View deal" with a price, "Check on ..." without one. Green for the three, grey for every other store, whichever is cheapest (the
  Best price tag still marks that row). Buttons that buy nothing use `.btn-primary`.
- **The eBay block is never empty:** with no listing of ours it shows this product and others of its set as tagged searches, with no price and no eBay call.
- **Singapore has no Amazon row:** we have no Amazon programme there. `tests/three-rows.test.ts`.

## 2027-01-02: My collection works like RiftCompare's, and is one tap away (owner)

"WE NEED TO IMPROVE THE COLLECTION TO BE SIMILAR TO HOW RIFTCOMPARE DOES IT ... WE NEED TO BE ABLE TO QUICKLY NAVIGATE TO IT AS WELL".

- The page: value today with this week's change, "Since you bought" (an item's paid price can be typed in), "What moved this week", a search that
  adds without leaving the page, then a picture of everything owned, dearest first.
- The way in: a Collection link in the header (icon from 768px, the word from 1440px, where the row has room), the phone's bottom bar, the menu.
- `w` in `/collection-prices.json` is the price a week ago on the SAME basis as today's, or absent. A price with no such record (often
  TCGplayer's own low) says nothing rather than comparing two different kinds of price; a change over 3x is a wrong listing and is left out. The
  week's total is said only when the items it covers are at least half of the value.
- `lib/vault-board.ts`, `components/vault/VaultBoard.tsx`, `board.css` and `CollectionHeaderLink.tsx` are the same files on nine card sites
  (Dex, MTG, TCG Prices, Gundam, Lorcana, YGO, Cyberpunk, Fab, SWU): change all nine. `tests/vault-board.test.ts`.

## 2027-01-02: 58 more UK and EU shops

Owner: "can we get some more eu and UK stores on our websitre please?"

YGO Compare gains 26 UK and 32 EU shops (`src/content/stores.ts`), from one sweep of about 1,500 shops for all the card sites. Each was asked through this site's own
reader and had sealed product of ours in stock, in pounds or euros.

- Left out: shops under three months old, under a year old with no second sign of life, with no contact details, that take crypto only, that only hand
  over at a counter, or that are a second address of a shop we list. A shop that refused us was not asked again.
- English product only, as before. A euro-priced shop whose unmarked titles mostly mean German, French, Spanish or Italian boxes was left out of this
  site: our readers can't tell those from English ones. No matching rule was changed.

## 2027-01-02: The home page shows the rest of the site in moving tiles

Owner: "can we also copy some of the homepage animations that https://dextcg.com/#features and put it on our card engine for all our tcg websites?"
Only the idea is taken (feature tiles whose pictures move as you scroll): no code, picture or wording of theirs.

- `components/home/MovingTiles.tsx` (the same file on the eleven card sites) sits under the price story, low on the page: two drifting rows of real products, an
  alert on a real box, a collection filling up, the same box in each country at its own price. Every picture and price is today's data.
- The pictures follow the scroll (CSS view timelines, transform and opacity only), so a fast scroll plays them faster and skips none. Without support for that, or
  under reduced motion, every tile simply stands finished. No words are ever hidden. `tests/moving-tiles.test.ts`.

## 2027-01-02: small region switches where prices are read

Bill: "there should be some more small areas that helps the users switch regions in our websites". The header and the home page had the switch; someone who
landed on a list, an item or a quick view had to scroll back up for it. `src/components/RegionLine.tsx` is one line, a flag and the region's name with the browser's own
menu behind it, and it now stands on lists, by the price rows, in the quick view and in the footer wherever one was missing. It is 13 files here.

- The choices are the site's own `MARKETS`: a region added or closed changes every switch with no edit.
- It uses the header's own way of switching, so the pick is remembered and the page reprices or moves to the same page in that region.
- Never a pop-up, a banner or a heading, and no price is converted. 32px to the eye, 44px to a finger.

## 2027-01-02: Visitor counting starts when a person does something

Bill: "whats going on today? This is a huge issue can we fix please? I cant sustain this amount of cost"; "make sure you fix the other sites too". On 1 January a fleet of
robots running real Chrome opened some 200,000 TCG Prices card pages; each fired paid Vercel Web Analytics events, US$25 in a day. Of its sampled visits 73,000
loaded a page and 177 ever moved a mouse, scrolled, tapped or typed.

- `components/HumanAnalytics.tsx` and `lib/human-visit.ts` (the same files on every site) load Vercel's script only at the first real tap, key, scroll or mouse
  move. What came before (the page view, its source, test exposures) is held and sent then. A tab sends at most 300 events.
- Nobody is blocked and no link, tag, price or page waits for it. A person who leaves without touching anything is no longer counted, so visitor numbers step down
  on the day this goes live; buy clicks do not. Compare rates across that day with care.
- `tests/human-analytics.test.ts` fails a bare `<Analytics>`.

## 2027-01-02: the visitor counting fix went out at once

Owner, 2027-01-02: "make urgent releases just in case our other sites get flooded tomorrow". So the change that makes visitor counting
wait for a real person was released out of turn, with `[owner-now] [urgent] [deploy]`, instead of riding the next price release. That yes
covered this one release only.
