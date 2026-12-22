// The ONE game-specific configuration file. YGO Compare, Lorcana Compare and
// Gundam Compare run the same engine (the Rift Compare playbook, rebuilt
// lean); everything that differs between them — names, colours, data sources,
// stores, copy — lives here or in src/content/. Keep engine code free of game
// names.
import type { SiteConfig } from "@/lib/site-types";
import { STORES } from "@/content/stores";

export const SITE: SiteConfig = {
  key: "ygo",
  name: "YGO Compare",
  shortName: "YGOCompare",
  wordmark: ["YGO", "COMPARE"],
  game: "Yu-Gi-Oh! TCG",
  gameShort: "Yu-Gi-Oh!",
  domain: "ygocompare.com",
  // The bare domain is the address (owner, 2026-10-26: ygocompare.com).
  apexHost: true,
  // ~96% of YGO Compare's affiliate earnings are sealed and pre-order rows (growth report, week to 2026-11-02): the
  // homepage opens with the big sealed hero (owner, 2026-11-03).
  homeSealedHero: true,
  tagline: "Compare Yu-Gi-Oh! booster box and sealed prices across every store",
  description:
    "Free Yu-Gi-Oh! sealed price comparison: live prices for booster boxes, tins, structure decks and collections across TCGplayer, eBay, Amazon and game stores in the US, UK, Canada and Australia.",
  keywords: [
    "yugioh booster box price",
    "yugioh booster box prices",
    "yugioh sealed prices",
    "yugioh tin price",
    "yugioh structure deck price",
    "yugioh pre-order",
  ],
  adminEmails: ["bill.jyang101@gmail.com"],
  supportEmail: "compareempire@gmail.com",
  // The Discord hub's invite for this site (lands in #yugioh), 2026-11-20.
  discordInvite: "https://discord.gg/Dg4qYhAV7X",
  instagram: "https://www.instagram.com/tcgprices.app/",
  ownerEmail: "bill.jyang101@gmail.com",
  impactSiteVerification: "3c00a442-a61e-4003-a422-540b7435b80d",

  priceAlerts: true,
  // The phone bottom nav (components/BottomNav.tsx, DECISIONS.md 2026-11-18): "optin" = only a visitor who opens any page with ?bn=1
  // sees it; "on" = everyone on a phone; "off" is the rollback (it ignores ?bn=1 too).
  bottomNav: "on",
  // Amazon US tracking ID in the owner's US Associates account (verified live 2026-10-28).
  amazonUsTag: "ygocompare-20",
  amazonAuTag: "ygocompare-22",
  tcgcsvCategoryId: 2,
  tcgplayerSlug: "yugioh",
  // Booster boxes in one Booster Box Case (eBay titles and store listings, 2026-11-07): a listing stating another count is another product.
  caseUnits: 12,
  ebay: {
    // The card number ("RA01-EN008") or the product name is specific enough;
    // sellers spell the game "Yu-Gi-Oh!", "Yugioh" and "YGO", so no game word.
    query: "",
    singlesCategoryId: "183454",
    sealedCategoryId: "183456",
    // Yu-Gi-Oh! has thousands of $10 cards: only $20+ cards get a call (every
    // sealed product does), so the 1,500 calls reach the cards buyers check.
    minPriceUsd: 20,
    // One eBay app, three sites (4,500 of its 5,000 a day): Lorcana 1,150,
    // Gundam 1,150, YGO 2,200 (2026-10-28; 1,500 each from the owner's
    // 2026-10-26 split, but Gundam and Lorcana spent ~1,000 a day covering every
    // eligible product while YGO's 3,400 eligible products hit the cap). Never
    // raise one without lowering another by the same amount.
    dailyBudget: 2200,
    // Lorcana runs at 06 UTC and Gundam at 18 UTC on the same app; eBay's
    // day resets at midnight Pacific, so each eBay day holds one run of each.
    runHourUtc: 12,
    // How sellers write (lib/import/ebay-title.ts). A search carries no game word (above), so other games' packs come back
    // too ("Tournament Pack Vol 7 Sealed One Piece Card Booster Pack"): a title that does not name this game, in one of these
    // spellings, has to be the product's name and nothing else. The pack in a mega tin is a product beside the tin.
    titles: {
      also: ["yugioh", "yu gi o", "yugi oh", "yuigoh", "yugui oh", "you gi oh", "ygo", "konami"],
      short: { SE: "Special Edition" },
      kinds: ["Mega Pack|Mega Booster Pack|Mega Tin Pack|Mega Tin Booster Pack"],
      optional: ["Wave"],
    },
  },

  // "LOB-EN005": set code, language, number. One number can exist in several
  // rarities (Rarity Collection, Quarter Century reprints), so titles that
  // name a rarity must name the product's own.
  numberStyle: "ygo",
  slugStyle: "name-number",
  rarityMustAgree: true,
  rarityAliases: {
    "Quarter Century Secret Rare": ["QCSR", "QCScR", "QCSCR", "Quarter Century Secret", "25th Secret Rare", "Quarter Century Rare"],
    "Starlight Rare": ["StR", "STR"],
    "Prismatic Secret Rare": ["PScR", "PSCR", "Prismatic Secret"],
    "Platinum Secret Rare": ["PlScR", "PLSCR", "Platinum Secret"],
    "Collector's Rare": ["Collectors Rare", "Collector’s Rare", "CR", "CoR"],
    "Prismatic Collector's Rare": ["PCR", "Prismatic Collectors Rare", "Prismatic Collector’s Rare"],
    "Prismatic Ultimate Rare": ["PUR"],
    "Grand Master Rare": ["GMR"],
    "Secret Pharaoh’s Rare": ["Secret Pharaoh's Rare", "Secret Pharaohs Rare"],
    "Ultra Pharaoh’s Rare": ["Ultra Pharaoh's Rare", "Ultra Pharaohs Rare"],
    "Ghost Rare": ["GR"],
    // Sellers often drop "Rare": "Black Rose Dragon - 1st Edition - Ultra". The
    // bare words are case-sensitive and the card's own name is removed first,
    // so "Ultimate Conductor Tyranno" is not read as a rarity.
    "Ultimate Rare": ["UtR", "UTR", "Ultimate"],
    "Secret Rare": ["ScR", "SCR", "Secret"],
    "Ultra Rare": ["UR", "Ultra"],
    "Super Rare": ["SR", "Super"],
  },
  // Tens of thousands of printings, most of them worth cents: cards under $1
  // in every printing stay out (except in new sets). Keeps the data, the
  // build and every server function small.
  catalogMinCardCents: 100,
  // Sealed only (owner, 2026-11-06: "I'm not seeing many people buy single Yu-Gi-Oh cards … have YGOcompare just for
  // sealed"): no single cards in the catalogue; old card URLs 301 to their set (DECISIONS.md 2026-11-06).
  sealedOnly: true,
  // The sitemap lists cards from $20 (about 2,200 of 15,000, the same floor
  // eBay uses) beside every sealed product, set and hub: sealed-first
  // (DECISIONS.md 2026-11-03). Cheaper cards keep their pages, reachable
  // through set pages and search; only the sitemap leaves them out.
  sitemapMinCardCents: 2000,
  extraAttrs: ["Attribute", "Card Type", "Monster Type", "MonsterType", "Attack", "Defense", "Link Rating", "LinkRating", "Rank", "Scale", "Pendulum Scale"],
  sealedTypes: [
    // Accessories TCGplayer lists beside the game: not sealed product.
    [/\b(sleeves?|playmat|game mat|duel(ist)? mat|deck box|deck case|binder|portfolio|card case|dice|field center|token pack|tokens?)\b/i, "Insert"],
    [/\bcase\b/i, "Case"],
    [/\bmega[- ]?tins?\b|\btins?\b/i, "Tin"],
    [/structure deck/i, "Structure Deck"],
    [/special edition/i, "Special Edition"],
    [/booster (box|display)|\bdisplay\b/i, "Booster Box"],
    [/booster pack|\bpack\b/i, "Booster Pack"],
    [/box set|collector'?s? (box|set)|collection|legendary decks?|gift/i, "Collection"],
  ],
  // Every rarity TCGplayer used for Yu-Gi-Oh! on 2026-10-26, rarest first.
  // TCGplayer Direct ships Yu-Gi-Oh! singles to Australia since 2026-10-07
  // (TCGplayer press release); the TCGplayer ad strip says so to AU visitors.
  tcgplayerDirectMarkets: ["AU"],
  // Crawlable hubs by card attribute (/cards/<facet>/<slug>), 2026-11-01.
  cardHubs: [
    { facet: "attribute", attr: "Attribute", noun: ["attribute", "attributes"], titleCase: true, exclude: ["Spell", "Trap"], title: "{v} attribute {game} cards", blurb: "Every Yu-Gi-Oh! monster has one of seven attributes: Dark, Light, Earth, Water, Fire, Wind and Divine." },
    { facet: "type", attr: "MonsterType", noun: ["monster type", "monster types"], exclude: ["Warior"], title: "{v}-Type {game} cards", blurb: "A monster's type is printed in brackets above its text, such as [Dragon/Effect]." },
  ],
  rarityOrder: [
    "Quarter Century Secret Rare",
    "Grand Master Rare",
    "Starlight Rare",
    "Ghost Rare",
    "Platinum Secret Rare",
    "Prismatic Secret Rare",
    "Prismatic Collector's Rare",
    "Prismatic Ultimate Rare",
    "Collector's Rare",
    "Ultimate Rare",
    "Ghost/Gold Rare",
    "10000 Secret Rare",
    "Secret Pharaoh’s Rare",
    "Ultra Pharaoh’s Rare",
    "Emblazoned Secret Rare",
    "Emblazoned Ultra Rare",
    "Gold Secret Rare",
    "Premium Gold Rare",
    "Gold Rare",
    "Platinum Rare",
    "Secret Rare",
    "Ultra Rare",
    "Super Rare",
    "Mosaic Rare",
    "Starfoil Rare",
    "Shatterfoil Rare",
    "Parallel Rare",
    "Duel Terminal Ultra Parallel Rare",
    "Duel Terminal Super Parallel Rare",
    "Duel Terminal Rare Parallel Rare",
    "Duel Terminal Normal Parallel Rare",
    "Duel Terminal Technology Ultra Rare",
    "Duel Terminal Technology Common",
    "Rare",
    "Promo",
    "Common",
  ],
  featureMinCents: 4000,
  chaseRarities: ["Quarter Century Secret Rare", "Grand Master Rare", "Starlight Rare", "Ghost Rare", "Platinum Secret Rare", "Prismatic Secret Rare", "Prismatic Collector's Rare", "Prismatic Ultimate Rare", "Collector's Rare", "Ultimate Rare"],

  theme: {
    brand: "#e8553d",
    brandLight: "#ff8a6b",
    brandDark: "#b8341f",
    accent: "#f2c14e",
    pageDark: "#0d0907",
    inkDark: ["#090605", "#120c0a", "#19110e", "#221813", "#3a2a21", "#574034"],
    wordmarkGradient: "linear-gradient(180deg, #fff1c9 0%, #f2c14e 50%, #c98a1b 100%)",
    displayFont: "Plus Jakarta Sans",
  },
  halloween: {
    headline: "Shadow Game: the Graveyard is open until 31 October",
    blurb: "Spooky season in the Shadow Realm: find the cheapest Zombie, Fiend and Ghost Rare cards before the clock strikes midnight.",
  },
  christmas: {
    headline: "Holiday Duel",
    blurb: "tins, booster boxes and structure decks to gift, cheapest store first",
  },

  stores: STORES,
  // The whole Compare Empire family, card games first (2026-10-27, DECISIONS.md
  // "Every site links the whole family"). `anchor` is the link text.
  sisterSites: [
    { name: "Rift Compare", url: "https://riftcompare.com", game: "Riftbound", anchor: "Riftbound card prices", search: "https://riftcompare.com/browse?q={q}" },
    { name: "OP Compare", url: "https://opcompare.app", game: "One Piece", anchor: "One Piece card prices", search: "https://opcompare.app/browse?q={q}" },
    { name: "DexCompare", url: "https://dexcompare.io", game: "Pokémon", anchor: "Pokémon sealed prices", search: "https://dexcompare.io/us/sealed?q={q}" },
    { name: "MTG Compare", url: "https://mtgcompare.app", game: "Magic", anchor: "Magic: The Gathering sealed prices", search: "https://mtgcompare.app/us/sealed?q={q}" },
    { name: "Gundam Compare", url: "https://gundamcompare.com", game: "Gundam", anchor: "Gundam Card Game prices", search: "https://gundamcompare.com/cards?q={q}" },
    { name: "Lorcana Compare", url: "https://lorcanacompare.com", game: "Disney Lorcana", anchor: "Disney Lorcana card prices", search: "https://lorcanacompare.com/cards?q={q}" },
    { name: "Cyberpunk Compare", url: "https://cyberpunkcompare.com", game: "Cyberpunk TCG", anchor: "Cyberpunk TCG prices", search: "https://cyberpunkcompare.com/cards?q={q}" },
    { name: "BandaiCompare", url: "https://bandaicompare.com", game: "Union Arena, Fusion World & Digimon", anchor: "Union Arena, Fusion World and Digimon prices", search: "https://bandaicompare.com/cards?q={q}" },
    { name: "WargameCompare", url: "https://wargamecompare.com", game: "Wargames", anchor: "Miniature wargame prices" },
  ],
  family: { id: "ygo" },
  social: { reddit: "https://www.reddit.com/r/yugioh/" },
};
