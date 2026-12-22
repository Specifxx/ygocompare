// Reads a Shopify store's collection through its public products.json — the
// same discovery path Rift Compare's importer uses for every Shopify store.
// 250 products a page; we stop at the first short page.
import type { StoreConfig } from "@/lib/site-types";
import { fetchJson, sleep } from "./http";
import { editionOf, foreignByLabel, languageSaid, saysEnglish } from "./match";

export interface ShopifyVariant {
  id: number;
  title: string;
  price: string;
  available: boolean;
  option1?: string | null;
  sku?: string | null;
}
export interface ShopifyProduct {
  id: number;
  title: string;
  handle: string;
  tags: string[] | string;
  product_type: string;
  variants: ShopifyVariant[];
  /** The shop's own page text. products.json carries it anyway: reading it is no extra request. */
  body_html?: string | null;
}

export interface StoreItem {
  title: string;
  url: string;
  cents: number;
  inStock: boolean;
  variantTitle: string;
  tags: string[];
  productType: string;
  /** Another language's print, by the shop's own page text or article number (foreignPrint). */
  foreign?: "label" | "sku";
}

const MAX_PAGES = 40;
// A variant title that is only a condition / language / finish choice. Any
// other variant title ("GD05 / R+") names a different printing and becomes
// its own item.
const CONDITION_ONLY = /^(default title|near mint|nm|nm-m|mint|lightly played|lp|moderately played|mp|heavily played|hp|damaged|dmg|played|excellent|good|english|en|foil|non-foil|normal|cold foil|holo|holofoil|[^/]*\b(nm|lp|mp|hp|near mint|played)\b[^/]*)$/i;
const BAD_CONDITION = /damaged|heavily|\bhp\b|\bdmg\b|poor|played\b(?!.*near)/i;

// A variant that is a graded slab, not the raw card.
export const GRADED_VARIANT =
  /\b(psa|bgs|cgc|beckett|sgc|graded|slab(bed)?|gem\s*mint|ace\s*grading|black\s*label)\b|\b(?:tag|ags)\s?(?:10|[1-9](?:\.5)?)\b/i;
export const isGradedVariant = (title: string | null | undefined): boolean => !!title && GRADED_VARIANT.test(title);

/** One offer per product: the cheapest in-stock Near Mint-ish variant, or the
 *  cheapest variant at all when nothing is in stock. */
export function pickVariant(p: ShopifyProduct): ShopifyVariant | null {
  // A graded slab sold as a variant of the raw card's product ("Graded - Beckett
  // 9.5", "PSA 10") is never the raw price, in or out of stock (OP Compare,
  // 2026-11-19: a US$115 slab shown as a Near Mint A$344 card).
  const raw = p.variants.filter((v) => !isGradedVariant(v.title));
  const ok = raw.filter((v) => !BAD_CONDITION.test(v.title || ""));
  const pool = ok.length ? ok : raw;
  const inStock = pool.filter((v) => v.available);
  const list = (inStock.length ? inStock : pool).slice().sort((a, b) => Number(a.price) - Number(b.price));
  return list[0] ?? null;
}

/** An option in another language ("Deutsch", "German / 1st Edition"): never the English product's price. "Englisch" is English. */
export function isForeignOption(title: string | null | undefined): boolean {
  const said = (title ?? "").split("/").map(languageSaid);
  return said.includes("foreign") && !said.includes("english");
}

// A French or German shop's own article number for the translated print ("KON-TIN25-FR"). Never "-ES", which is an Expansion Set elsewhere.
const FOREIGN_SKU = /[-_](?:FR|DE)$/;

/**
 * Where a listing says, outside its title, address and options, that it is another language's print: a label in its page's text ("Langue :
 * Française"), or its article number. A title or an option that says English outranks both. The shop's tags are not read: across the 1,042
 * shops TCG Prices tested on 2026-12-22 they were wrong about as often as right. The rule may only refuse.
 */
export function foreignPrint(p: Pick<ShopifyProduct, "title" | "variants" | "body_html">): StoreItem["foreign"] {
  if (saysEnglish(p.title) || p.variants.some((v) => (v.title ?? "").split("/").some((x) => languageSaid(x) === "english"))) return undefined;
  if (foreignByLabel(p.body_html)) return "label";
  return p.variants.length > 0 && p.variants.every((v) => FOREIGN_SKU.test((v.sku ?? "").trim())) ? "sku" : undefined;
}

// Shopify Markets prices by the VISITOR's country. GitHub's runners are in the
// US, so without ?country= an Australian store answers in converted US dollars
// (Gameology's A$179.95 box came back as 135.00 on 2026-10-25). Every request
// names the store's own country, as Rift Compare's importer does; eurozone
// stores all use ES (one EUR price across the single market).
const ISO: Record<string, string> = { US: "US", UK: "GB", CA: "CA", AU: "AU", SG: "SG", EU: "ES" };
export const countryOf = (store: StoreConfig) => store.country ?? ISO[store.market];

/** The currency the storefront charges (cart.js, else meta.json), or null if
 *  neither answers. Rift Compare once published a Canadian store's CAD prices
 *  as US$ for ten days; this check runs before every store's import. */
export async function storeCurrency(store: StoreConfig): Promise<string | null> {
  for (const path of ["/cart.js", "/meta.json"]) {
    try {
      const d = await fetchJson<{ currency?: string }>(`${store.base}${path}?country=${countryOf(store)}`, {}, 1);
      if (d.currency) return d.currency;
    } catch {}
  }
  return null;
}

export async function fetchStore(store: StoreConfig): Promise<StoreItem[]> {
  const seen = new Set<number>();
  const out: StoreItem[] = [];
  for (const handle of store.collections) {
    for (let page = 1; page <= MAX_PAGES; page++) {
      const url = `${store.base}/collections/${handle}/products.json?limit=250&page=${page}&country=${countryOf(store)}`;
      const data = await fetchJson<{ products: ShopifyProduct[] }>(url);
      for (const p of data.products) {
        if (seen.has(p.id)) continue;
        seen.add(p.id);
        const tags = Array.isArray(p.tags) ? p.tags : String(p.tags || "").split(",").map((t) => t.trim());
        const foreign = foreignPrint(p);
        p.variants = p.variants.filter((v) => !isForeignOption(v.title));
        const printingVariants = p.variants.filter((v) => !CONDITION_ONLY.test((v.title || "").trim()));
        // Condition variants that also name an edition ("Near Mint 1st Edition",
        // "Lightly Played Unlimited") are one offer per edition, never mixed.
        const editions = new Set(p.variants.map((v) => editionOf(v.title || "")));
        // Checked first: "Near Mint / 1st Edition" style variants would
        // otherwise each become an item, damaged copies included.
        const groups: { title: string; variants: ShopifyVariant[] }[] =
          editions.size > 1
            ? [...editions].map((e) => ({ title: e ? `${p.title} ${e}` : p.title, variants: p.variants.filter((v) => editionOf(v.title || "") === e) }))
            : printingVariants.length > 1 && printingVariants.length === p.variants.length
              ? printingVariants.filter((v) => !BAD_CONDITION.test(v.title || "")).map((v) => ({ title: `${p.title} ${v.title}`, variants: [v] }))
              : [{ title: p.title, variants: p.variants }];
        for (const g of groups) {
          const v = pickVariant({ ...p, variants: g.variants });
          if (!v) continue;
          const cents = Math.round(Number(v.price) * 100);
          if (!Number.isFinite(cents) || cents <= 0) continue;
          out.push({
            title: g.title,
            url: `${store.base}/products/${p.handle}?variant=${v.id}`,
            cents,
            inStock: v.available,
            variantTitle: v.title === "Default Title" ? "" : v.title,
            tags,
            productType: p.product_type || "",
            ...(foreign ? { foreign } : {}),
          });
        }
      }
      if (data.products.length < 250) break;
      await sleep(800);
    }
  }
  return out;
}
