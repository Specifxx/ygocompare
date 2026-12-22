// Every release of one sealed type, newest first, with today's prices: what "yugioh structure decks in order" and "every yugioh tin" ask a
// type page for, and a grid sorted by what people buy never says (Lorcana Compare #387 and #404, 2026-12-22, for this game). One row a
// RELEASE, not a product: a structure deck is filed here as a 1st Edition, an Unlimited Edition and a display of each. Dates are TCGplayer's,
// as on /sets. Drawn by components/TypeList.tsx; tests/type-list.test.ts. DECISIONS.md, 2026-12-26.
import { SITE } from "@/site.config";
import { checkedDay } from "@/lib/checked-day";
import { priceOf, refCents, setById } from "@/lib/data";
import { money } from "@/lib/format";
import { rankProducts } from "@/lib/home-demand";
import { shortName } from "@/lib/names";
import { isPreorder, longDate, todayIso } from "@/lib/preorders";
import type { Offer, Product, SetInfo } from "@/lib/site-types";
import { sourceNameServer } from "@/lib/sources";

export interface Release {
  /** The product's name without its edition; the set's where the release holds different ones (six tins, one a duelist). */
  name: string;
  /** The product's own page, or the set's when there are several to choose from. */
  href: string;
  on: string;
  upcoming: boolean;
  /** The cheapest US store that has it, and TCGplayer's lowest market price: of `products`, so "from" when there are several. */
  store: Offer | null;
  marketCents: number | null;
  products: Product[];
}

/** Filed under the type and not one: decks sold by the box, a pack out of a tin, three decks as one lot. */
const NOT_ONE: Record<string, RegExp> = {
  "Booster Box": /\b(?:deck|starter|bundle)\b/i,
  Tin: /\bmega[- ]pack\b(?! tin)/i,
  Collection: /\bset of \d/i,
};
/** A bigger or odder box of the same release: left out when the plain one is there. */
const NOT_PLAIN = /\b(?:display|blister|sleeved|retail exclusive|special set|set of \d+|\d+-pack|combo|bundle|pack box)\b|\bchampionship \d+ box$/i;
/** A box and a case ARE a display and a case: only the retail exclusive beside one is odd. */
const plainFor = (type: string | null) => (type === "Booster Box" || type === "Case" ? /\bretail exclusive\b/i : NOT_PLAIN);

/** "Cyber Strike Structure Deck [1st Edition]" and "... - Unlimited Edition" are one name. */
const withoutEdition = (name: string): string => shortName(name).replace(/\s+/g, " ").replace(/\s*(?:\[[^\]]*edition[^\]]*\]|- (?:1st|unlimited) edition)$/i, "").trim();

/** The cheapest US store with it in stock (before release: open for pre-order). TCGplayer has its own column; eBay and Amazon are never a store. */
export function cheapestUsStore(offers: readonly Offer[], upcoming: boolean): Offer | null {
  return offers
    .filter((o) => o.market === "US" && o.currency === "USD" && o.inStock && !o.stale && o.cents > 0 && (upcoming || !o.preorder) && !["ebay", "amazon", "tcgplayer"].includes(o.source))
    .sort((a, b) => a.cents - b.cents)[0] ?? null;
}

const lowest = (list: readonly (number | null)[]): number | null => list.reduce<number | null>((low, c) => (c && (low == null || c < low) ? c : low), null);

export function typeReleases(items: readonly Product[], today = todayIso()): Release[] {
  const bySet = new Map<SetInfo, Product[]>();
  for (const p of items) {
    const s = setById(p.setId);
    // A promo group's date is the day TCGplayer opened the group, not the day the product came out.
    if (!s?.releasedOn || /\bpromotional cards\b/i.test(s.name) || NOT_ONE[p.sealedType ?? ""]?.test(p.name)) continue;
    bySet.set(s, [...(bySet.get(s) ?? []), p]);
  }
  return [...bySet]
    .map(([s, all]): Release => {
      const plain = all.filter((p) => !plainFor(p.sealedType).test(p.name));
      const products = plain.length ? plain : all;
      const names = new Set(products.map((p) => withoutEdition(p.name)));
      const upcoming = isPreorder(s, today);
      return {
        name: names.size === 1 ? [...names][0] : s.name,
        href: products.length === 1 ? `/card/${products[0].slug}` : `/sets/${s.slug}`,
        on: s.releasedOn!,
        upcoming,
        store: cheapestUsStore(products.flatMap((p) => priceOf(p.id).offers), upcoming),
        marketCents: lowest(products.map((p) => refCents(p.id))),
        products,
      };
    })
    .sort((a, b) => b.on.localeCompare(a.on) || a.name.localeCompare(b.name));
}

/** The types whose name is what people ask with. "Collection" and "Deck" are our filing: a count of them would answer another question. */
const ASKED: Record<string, { one: string; counted: boolean }> = {
  "booster-box": { one: "booster box", counted: false }, // older boxes are missing from TCGplayer's list, so no count
  "booster-pack": { one: "booster pack", counted: false },
  "structure-deck": { one: "structure deck", counted: true },
  "starter-deck": { one: "starter deck", counted: true },
  tin: { one: "tin", counted: true },
};

/** The questions a list in order answers, in its own words. */
export function typeFaq(slug: string, releases: readonly Release[], day = checkedDay()): { q: string; a: string }[] {
  const kind = ASKED[slug];
  const out = releases.filter((r) => !r.upcoming);
  if (!kind || out.length < 2) return [];
  const many = `${SITE.gameShort} ${kind.one.replace(/x$/, "xe")}s`;
  const next = releases.filter((r) => r.upcoming).sort((a, b) => a.on.localeCompare(b.on))[0];
  const when = (r: Release) => `${r.name} (${longDate(r.on)})`;
  const faq = [{ q: `What is the newest ${SITE.gameShort} ${kind.one}?`, a: `${out[0].name}, released ${longDate(out[0].on)}.${next ? ` The next one is ${next.name}, out on ${longDate(next.on)}.` : ""}` }];
  if (kind.counted) faq.push({ q: `How many ${many} are there?`, a: `We list ${out.length} releases, from ${when(out[out.length - 1])} to ${when(out[0])}. A reprint with a new date counts on its own.` });
  // The ones people look at most, never the cheapest: the cheapest of a type is a mini, or a listing we misread.
  const of = new Map(out.filter((r) => r.store).flatMap((r) => r.products.map((p) => [p.id, r] as const)));
  const wanted = [...new Set(rankProducts([...of.values()].flatMap((r) => r.products)).map((p) => of.get(p.id)!))].slice(0, 3);
  if (wanted.length) faq.push({
    q: `Which ${many} are in stock?`,
    a: `At US stores${day ? ` on ${day}` : " today"}, the ones people look at most: ${wanted.map((r) => `${r.name}, ${r.products.length > 1 ? "from " : ""}${money(r.store!.cents)} at ${sourceNameServer(r.store!).trim()}`).join("; ").replace(/\.$/, "")}.`,
  });
  return faq;
}
