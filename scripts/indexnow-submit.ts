// Tells IndexNow which pages changed, and only those. Bing takes it, and Copilot, Yahoo and most of DuckDuckGo answer from Bing's index;
// Google does not. It runs once the release is live (scripts/wait-release.sh): a page pinged sooner is read as it was or, when it is new,
// as a 404. A page is sent when
//   - it was never sent: every page the sitemap lists, and every product and set page these engines may list though Google may not
//     (lib/robots-meta.ts). Never a page noindex for everyone;
//   - a set or pre-order page's first line (lib/answer-lines.ts) names another price or shop, or is worded anew. Its day is left out: a
//     line that only grew a day older is no change;
//   - it is the home page or a list of the day's prices (DAILY, the product types), once a day; or a guide, when it is edited;
//   - a product's cheapest in-stock US store price moved 5% or more, or the sentence on every product page is worded anew.
// Until 2026-12-22 every address of the sitemap went out with each run, changed or not, to bring Bing back after nine days of redirects to
// TCG Prices (owner, 2026-12-18); the first run of this one still sends them all. At most 1,000 URLs a run: lists, sets and guides first,
// then products, dearest first. What does not fit stays due. What was sent is data/state/indexnow.json (public: prices and fingerprints
// only), committed by refresh-prices.yml.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sitemap from "@/app/sitemap";
import { productAnswer, setAnswer } from "@/lib/answer-lines";
import { partsText, type Part } from "@/lib/answer-parts";
import { meta, priceOf, products } from "@/lib/data";
import { sealedHubs, sealedSets, setAnswerInput } from "@/lib/hubs";
import { productListing, setListing } from "@/lib/index-asks";
import { posts } from "@/lib/posts";
import { preorderPath, todayIso } from "@/lib/preorders";
import { SITE_URL } from "@/lib/site";
import type { Offer } from "@/lib/site-types";

export const MOVE_PCT = 5;
export const MAX_URLS = 1000;
/** What a page was when it was sent: its price in cents, a fingerprint of its words, or null when it has neither to compare. */
export type Sent = number | string | null;
export interface Page { url: string; is: Sent }
/** `words`: the sentence every product page carries, as it stood when the product pages were sent. */
export interface IndexNowState { sent: Record<string, Sent>; words?: string; at: string }

export const fingerprint = (text: string): string => createHash("sha1").update(text).digest("hex").slice(0, 8);

/** Pure: is this page news to an engine that was last told of it as `was` (undefined: never)? */
export function changed(was: Sent | undefined, is: Sent): boolean {
  if (was === undefined) return true;
  if (is === null) return false;
  if (typeof was === "number" && typeof is === "number") return Math.abs(is - was) / was >= MOVE_PCT / 100;
  return was !== is;
}

/** Pure: the changed pages to send this run: those with words of their own first, then products, dearest first. */
export function pick(pages: readonly Page[], sent: Record<string, Sent>): string[] {
  const weight = (is: Sent) => (typeof is === "string" ? Number.MAX_SAFE_INTEGER : is ?? 0);
  return pages.filter((p) => changed(sent[p.url], p.is)).sort((a, b) => weight(b.is) - weight(a.is)).slice(0, MAX_URLS).map((p) => p.url);
}

/** Pure: the cheapest price a US store asks today, in cents. */
export function cheapestUsStore(offers: readonly Offer[]): number | null {
  const open = offers.filter((o) => o.market === "US" && o.currency === "USD" && o.inStock && o.cents > 0 && !["ebay", "amazon", "tcgplayer"].includes(o.source));
  return open.length ? Math.min(...open.map((o) => o.cents)) : null;
}

const wordsOf = (parts: readonly Part[]): string => fingerprint(partsText(parts));

/** The sentence every product page carries, written for one made-up product: when it reads differently, all of them do. */
export function productWords(): string {
  const offer = { source: "store", market: "US", currency: "USD", cents: 100, inStock: true } as Offer;
  return wordsOf(productAnswer({ name: "Product", upcoming: false, refCents: null, offers: [offer], day: null }, "US"));
}

/** The home page and the lists that show each day's prices. A sale page out of season is not in the sitemap, so not sent. */
const DAILY = ["/", "/sealed", "/sets", "/releases", "/market", "/preorders", "/events", "/movers", "/hot-100", "/price-report", "/tools/deal-finder", "/black-friday", "/cyber-monday", "/boxing-day", "/january-sales", "/lunar-new-year"];

/** Every page these engines may list, with what to compare it by. */
export function pages(): Page[] {
  const today = meta()?.updatedAt?.slice(0, 10) ?? todayIso();
  const is = new Map<string, Sent>();
  for (const p of products()) is.set(`/card/${p.slug}`, cheapestUsStore(priceOf(p.id).offers));
  for (const p of [...DAILY, ...sealedHubs().map((h) => `/sealed/${h.slug}`)]) is.set(p, today);
  for (const p of posts()) is.set(`/blog/${p.slug}`, fingerprint(JSON.stringify(p)));
  for (const s of sealedSets()) {
    const words = wordsOf(setAnswer({ ...setAnswerInput(s), day: null }, "US"));
    is.set(`/sets/${s.slug}`, words).set(preorderPath(s), words);
  }
  const open = [
    ...sitemap().map((e) => e.url),
    ...sealedSets().filter((s) => setListing(s) !== "nobody").map((s) => `${SITE_URL}/sets/${s.slug}`),
    ...products().filter((p) => productListing(p) !== "nobody").map((p) => `${SITE_URL}/card/${p.slug}`),
  ];
  return [...new Set(open)].map((url) => ({ url, is: is.get(new URL(url).pathname) ?? null }));
}

async function main() {
  const key = process.env.INDEXNOW_KEY;
  if (!key) return console.log("[indexnow] INDEXNOW_KEY not set — skipped");
  const file = path.join(process.cwd(), "data/state/indexnow.json");
  let state: IndexNowState = { sent: {}, at: "" };
  try { state = JSON.parse(fs.readFileSync(file, "utf8")); } catch {}
  const words = productWords();
  if (state.words !== words) for (const url of Object.keys(state.sent)) if (url.startsWith(`${SITE_URL}/card/`)) delete state.sent[url];
  const all = pages();
  const urls = pick(all, state.sent);
  if (!urls.length) return console.log("[indexnow] no page changed, nothing sent");
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ host: new URL(SITE_URL).host, key, keyLocation: `${SITE_URL}/indexnow-key.txt`, urlList: urls }),
  });
  console.log(`[indexnow] ${res.status} for ${urls.length} URLs`);
  if (res.status >= 200 && res.status < 300) {
    const byUrl = new Map(all.map((p) => [p.url, p.is]));
    for (const u of urls) state.sent[u] = byUrl.get(u) ?? null;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ sent: state.sent, words, at: new Date().toISOString() } satisfies IndexNowState));
  }
}
if (process.argv[1]?.endsWith("indexnow-submit.ts")) main();
