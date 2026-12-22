// The first line under a page's heading: today's answer in one sentence (owner, 2026-12-22, AEO: "we need to focus"). Free ChatGPT
// answers from its own index, which keeps a page's address, its title and about 200 characters from the heading on, and nine in ten of
// those answers open no page at all. So whatever stands here is what an assistant knows of the page. It was "2 sealed products, compared
// across every store we track"; now it is what is cheapest, where, on which day, and who checked. Ported from Lorcana Compare
// (lorcanacompare #410, #414) and SWUCompare, with this game's names: a box comes as a 1st Edition and an Unlimited one, and a
// "Structure Deck: Cyber Strike" is sold as the "Cyber Strike Structure Deck".
//
// Every number is one the page already shows. A store is a store: never TCGplayer, eBay or Amazon. A price is in its market's own
// currency, never converted. Our name stands in the line because the title does not carry it: an answer can only credit a name it was
// given. Pure (tests/answer-lines.test.ts); drawn, in the visitor's own market, by components/AnswerLine.tsx.
import { SITE } from "@/site.config";
import type { MarketLines, Part } from "@/lib/answer-parts";
import { money } from "@/lib/format";
import { withGame } from "@/lib/preorders";
import { CURRENCY, MARKETS, type Market, type Offer } from "@/lib/site-types";

const PLACE: Record<Market, { place: string; adjective: string }> = {
  US: { place: "the US", adjective: "US" },
  UK: { place: "the UK", adjective: "UK" },
  CA: { place: "Canada", adjective: "Canadian" },
  AU: { place: "Australia", adjective: "Australian" },
  EU: { place: "Europe", adjective: "European" },
  SG: { place: "Singapore", adjective: "Singapore" },
};
const NOT_A_STORE = new Set(["ebay", "tcgplayer", "amazon"]);
type NameOf = (o: Offer) => string;
const onDay = (day: string | null): Part[] => (day ? [" on ", { date: day }] : [" today"]);
const checkedBy = (day: string | null): Part[] => [`, checked by ${SITE.name}`, ...onDay(day), ": "];
/** "$119.99" to an American; everyone else is told whose dollars they are. */
const price = (cents: number, of: Market, reader: Market): Part => ({ price: `${of === "US" && reader !== "US" ? "US" : ""}${money(cents, CURRENCY[of])}` });
/** The full stop after a store, unless its own name ends in one ("Wilson Trading Card Co."). */
const stop = (store: string): string => (store.endsWith(".") ? "" : ".");

/** A row a visitor can take today at a store in their market. Before release every row is a pre-order; after it, one is not in stock. */
const openIn = (market: Market, upcoming: boolean) => (o: Offer): boolean =>
  o.market === market && o.currency === CURRENCY[market] && o.inStock && !o.stale && o.cents > 0 && (upcoming || !o.preorder) && !NOT_A_STORE.has(o.source);
/** Cheapest first; two stores at one price stand in the page's own order. */
const openRows = (offers: readonly Offer[], market: Market, upcoming: boolean): Offer[] => offers.filter(openIn(market, upcoming)).sort((a, b) => a.cents - b.cents);

export interface AnswerProduct {
  /** The product's short name, as its tile shows it. */
  name: string;
  sealedType: string | null;
  /** TCGplayer's market price, US cents. */
  refCents: number | null;
  offers: readonly Offer[];
}
export interface SetInput {
  set: string;
  upcoming: boolean;
  products: readonly AnswerProduct[];
  /** "22 December 2026", the day the prices were read (lib/checked-day.ts); null is never guessed. */
  day: string | null;
  storeName: NameOf;
}

/** What people ask for first; a type not named here comes after them. */
const ASKED_FOR = ["Booster Box", "Structure Deck", "Starter Deck", "Tin", "Collection", "Deck", "Special Edition", "Booster Pack", "Case"];
const rank = (type: string): number => ASKED_FOR.indexOf(type) + 1 || ASKED_FOR.length + 1;
/** The product people mean by a type, in whichever edition: the booster box, never the mini box or the retail exclusive filed beside it. */
const PLAIN = /^(?:booster (?:box|display|pack)|(?:box )?display|(?:structure|starter) deck)(?: \[[^\]]+\])?$/i;

interface Row { type: string; label: string; cents: number; store: string }

/** One row per type, what people ask for first: the plain product when the set has it open, else the cheapest. */
export function askedFirst<T extends Pick<Row, "type" | "label" | "cents">>(rows: readonly T[], n = 2): T[] {
  const best = [...new Set(rows.map((x) => x.type))].map((type) => {
    const of = rows.filter((x) => x.type === type);
    const plain = of.filter((x) => PLAIN.test(x.label));
    return [...(plain.length ? plain : of)].sort((a, b) => a.cents - b.cents)[0];
  });
  return best.sort((a, b) => rank(a.type) - rank(b.type) || a.cents - b.cents).slice(0, n);
}

/** A set's words in their order, whatever stands between them: TCGplayer writes "Blue Eyes" in a set's name and "Blue-Eyes" in its box's. */
const wordsOf = (set: string): RegExp => new RegExp(`^${(set.match(/[\p{L}\p{N}]+/gu) ?? ["$^"]).join("[^\\p{L}\\p{N}]+")}(?![\\p{L}\\p{N}])`, "iu");

/** A product's name without its set: "Glorious Victors Booster Box [1st Edition]" in Glorious Victors -> "Booster Box [1st Edition]", and
 *  "Cyber Strike Structure Deck" in Structure Deck: Cyber Strike -> "Structure Deck". "" when it is the set itself; whole when in doubt. */
export function withoutSet(name: string, set: string): string {
  const whole = name.replace(/\s+/g, " ").trim();
  for (const s of [set, set.replace(/^(?:structure|starter) deck:\s*/i, "")]) {
    const found = whole.match(wordsOf(s));
    if (!found) continue;
    const rest = whole.slice(found[0].length);
    if (!/[\p{L}\p{N}]/u.test(rest)) return "";
    if (/^[\s:–—-]/.test(rest)) return rest.replace(/^[\s:–—-]+/, "").trim();
  }
  return whole;
}

/** What the set sells, each with the words that name it inside a line about the set. Loose extras (a tuck box filed as "Other", "Case File
 *  Cards" filed as cases) are left out; a boxed product that is its own set is not. */
function products(i: SetInput) {
  const sold = i.products.flatMap((p) => {
    const short = withoutSet(p.name, i.set);
    return !p.sealedType || (p.sealedType === "Other" && short !== "") || (p.sealedType === "Case" && !/\bcase(?: \[[^\]]+\])?$/i.test(p.name.trim())) ? [] : [{ ...p, type: p.sealedType, short }];
  });
  return sold.map((p) => {
    // An edition alone names nothing: "[1st Edition] - Set of 3" -> "Set of 3 [1st Edition]", "[1st Edition]" -> "Deck [1st Edition]".
    const [, edition, after] = p.short.match(/^(\[[^\]]+\])[\s-]*(.*)$/) ?? [];
    if (edition) return { ...p, label: `${after || p.type} ${edition}` };
    // A name the set's cannot be taken from gives way to its type, unless the set has two of it.
    const whole = p.short === p.name.replace(/\s+/g, " ").trim();
    return { ...p, label: whole && sold.filter((x) => x.type === p.type).length === 1 ? p.type : p.short };
  });
}

/** The market's cheapest open store for each product, what people ask for first. */
const cheapest = (i: SetInput, market: Market, n?: number): Row[] =>
  askedFirst(
    products(i).flatMap((p): Row[] => openRows(p.offers, market, i.upcoming).slice(0, 1).map((o) => ({ type: p.type, label: p.label, cents: o.cents, store: i.storeName(o).trim() }))),
    n,
  );
const say = (r: Row, of: Market, reader: Market): Part[] => [r.label ? `${r.label} ` : "", price(r.cents, of, reader), ` at ${r.store}`];
const sayAll = (rows: readonly Row[], market: Market): Part[] => [...rows.flatMap((r, k) => [k ? ", " : "", ...say(r, market, market)]), stop(rows[rows.length - 1].store)];

/** /sets/<set> and /preorders/<set>: the cheapest booster box and the next thing people ask for, each with the store that has it. */
export function setAnswer(i: SetInput, market: Market): Part[] {
  const m = PLACE[market];
  const phrase = withGame(i.set);
  const top = cheapest(i, market);
  if (top.length) return [`Cheapest ${phrase} ${i.upcoming ? "pre-orders" : "prices"} in ${m.adjective} stores`, ...checkedBy(i.day), ...sayAll(top, market)];
  // Nobody here has it: say so, then where it can be had, then what TCGplayer's sellers get for it.
  const other = MARKETS.filter((x) => x !== market).flatMap((x) => cheapest(i, x, 1).map((r) => ({ r, x })))[0];
  const ref = askedFirst(products(i).flatMap((p) => (p.refCents ? [{ type: p.type, label: p.label, cents: p.refCents }] : [])), 1)[0];
  return [
    `${SITE.name} found no ${m.adjective} store with ${phrase} ${i.upcoming ? "open for pre-order" : "in stock"}`,
    ...onDay(i.day),
    ".",
    ...(other ? [` In ${PLACE[other.x].place}: `, ...say(other.r, other.x, market), stop(other.r.store)] : []),
    ...(ref ? [` TCGplayer's market price: ${ref.label ? `${ref.label} ` : ""}`, price(ref.cents, "US", market), "."] : []),
  ];
}

/** /preorders: the next release a store in this market takes orders for, else the next one. Soonest first, as the page lists them. */
export function preordersAnswer(releases: readonly SetInput[], market: Market): Part[] {
  const next = releases.find((r) => cheapest(r, market, 1).length) ?? releases[0];
  return next ? setAnswer(next, market) : [];
}

/** /sets: the newest set that is out, on its day, with its cheapest prices in the market. */
export function setsAnswer(newest: SetInput, released: string, market: Market): Part[] {
  const top = cheapest(newest, market);
  const lead = `The newest ${SITE.gameShort} set is ${newest.set} (${released})`;
  return top.length ? [`${lead}. Cheapest in ${PLACE[market].adjective} stores`, ...checkedBy(newest.day), ...sayAll(top, market)] : [`${lead}.`];
}

export interface ProductInput { name: string; upcoming: boolean; refCents: number | null; offers: readonly Offer[]; day: string | null; storeName: NameOf }

/** /card/<product>: who checked and on which day come first, because the page's big price stands above the line. "Store price": on three
 *  products in four that big price is TCGplayer's or eBay's, and lower than any store's. */
export function productAnswer(i: ProductInput, market: Market): Part[] {
  const lead: Part[] = [`Checked by ${SITE.name}`, ...onDay(i.day), ": "];
  const rows = openRows(i.offers, market, i.upcoming);
  const state = i.upcoming ? "open for pre-order" : "in stock";
  if (rows.length) {
    const store = i.storeName(rows[0]).trim();
    const n = new Set(rows.map((o) => o.source)).size;
    return [...lead, `the cheapest store ${i.upcoming ? "pre-order" : "price"} for ${i.name} in ${PLACE[market].place} is `, price(rows[0].cents, market, market), ` at ${store}`, n > 1 ? `, one of ${n} stores with it ${state}.` : stop(store)];
  }
  const other = MARKETS.flatMap((m) => openRows(i.offers, m, i.upcoming).slice(0, 1))[0];
  if (other) {
    const store = i.storeName(other).trim();
    return [...lead, `no ${PLACE[market].adjective} store has ${i.name} ${state}. In ${PLACE[other.market].place}: `, price(other.cents, other.market, market), ` at ${store}`, stop(store)];
  }
  return [...lead, `no store we read has ${i.name} ${state}.`, ...(i.refCents ? [" TCGplayer's market price is ", price(i.refCents, "US", market), "."] : [])];
}

/** A product as the lists speak of it: "Yu-Gi-Oh! Glorious Victors Booster Box [1st Edition]". `label` is what is left without the set. */
export interface WantedProduct { name: string; label: string; offers: readonly Offer[] }

/** The next store asks at most a fifth more: a price far under every other store's is the likeliest to be a misread listing. */
const BACKED = 1.2;

/**
 * The home page, /sealed and /sealed/<type>: the product people open most that a store in the market has in stock, and that store. Of the
 * three they open most the plain one speaks for the game. Never "the cheapest box": that is often a listing filed as the wrong product,
 * and for the same reason a second store must ask about the same.
 */
export function wantedAnswer(list: readonly WantedProduct[], market: Market, day: string | null, storeName: NameOf): Part[] {
  const open = list
    .flatMap((p) => {
      const [o, next] = openRows(p.offers, market, false).filter((x, k, all) => all.findIndex((y) => y.source === x.source) === k);
      return next && next.cents <= o.cents * BACKED ? [{ ...p, cents: o.cents, store: storeName(o).trim() }] : [];
    })
    .slice(0, 3);
  const top = open.find((p) => PLAIN.test(p.label)) ?? open[0];
  return top ? [`Cheapest ${top.name} in ${PLACE[market].adjective} stores`, ...checkedBy(day), price(top.cents, market, market), ` at ${top.store}`, stop(top.store)] : [];
}

export interface SaleDeal { market: Market; name: string; cents: number; pct: number }
/** /boxing-day, /january-sales and /lunar-new-year: the deal people want most in each of the page's first three countries, in the page's
 *  order. One line for every reader, so a dollar always says whose it is. */
export function saleAnswer(deals: readonly SaleDeal[], day: string | null): Part[] {
  if (!deals.length) return [];
  const each = deals.map((d, k): Part[] => [`${k ? "; " : ""}in ${PLACE[d.market].place}, ${d.name} `, { price: `${d.market === "US" ? "US" : ""}${money(d.cents, CURRENCY[d.market])}` }, ` (${d.pct}% under${k ? "" : " the store median"})`]);
  return ["Top deals", ...checkedBy(day), ...each.flat(), "."];
}

/** /tools/deal-finder: the US store deal people want most, under TCGplayer's market price like every row of the tool. */
export function dealAnswer(d: { name: string; cents: number; store: string; pct: number } | null, day: string | null): Part[] {
  return d ? ["Top US deal", ...checkedBy(day), `${d.name}, `, { price: `US${money(d.cents)}` }, ` at ${d.store}, ${d.pct}% under TCGplayer's market price.`] : [];
}

export interface Moved { name: string; cents: number; change: number }
/** /movers and /hot-100: what TCGplayer's market price rose and fell most this week, as the page's first rows show it. */
export function moversAnswer(up: Moved | null, down: Moved | null, day: string | null): Part[] {
  const one = (m: Moved): Part[] => [`${m.name}, ${m.change < 0 ? "down" : "up"} ${Math.abs(m.change).toFixed(1)}% to `, { price: `US${money(m.cents)}` }];
  if (!up) return [];
  return ["Biggest riser this week", ...checkedBy(day), ...one(up), ...(down ? ["; biggest faller, ", ...one(down)] : []), " (TCGplayer market price)."];
}

/** One line per market, for components/AnswerLine.tsx to pick from. A market with nothing to say is left out. */
export function byMarket(line: (market: Market) => Part[]): MarketLines {
  return Object.fromEntries(MARKETS.map((m) => [m, line(m)] as const).filter(([, parts]) => parts.length > 0));
}
