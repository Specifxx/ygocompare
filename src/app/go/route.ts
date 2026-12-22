// Every outbound buy link goes through here: the destination is checked
// against known shop hosts (so /go is not an open redirect), tagged with the
// affiliate parameters, and the visitor is sent on. The click itself is
// recorded by the "buy_click" Vercel Analytics event (BuyClickTracker); there
// is no database.
import { NextResponse } from "next/server";
import { SITE } from "@/site.config";
import { subId, tagged } from "@/lib/affiliate";
import { isAiReader } from "@/lib/ai-reader";
import { looksLikeBot, stripAffiliateParams } from "@/lib/bot-click";
import { productById } from "@/lib/data";

export const dynamic = "force-dynamic";

const ALLOWED = [
  /(^|\.)ebay\.(com|co\.uk|com\.au|ca|de|fr|it|es)$/i,
  /(^|\.)tcgplayer\.com$/i,
  /(^|\.)amazon\.(com|co\.uk|ca|com\.au|de)$/i,
  ...[...SITE.stores, ...(SITE.kits?.stores ?? [])].map((s) => new RegExp(`(^|\\.)${new URL(s.base).hostname.replace(/^www\./, "").replace(/\./g, "\\.")}$`, "i")),
];

/** An AI reader's answer: our page of the product the link stands beside, else the home page. Same host, never the shop. */
function toOurPage(pid: number | null, base: string) {
  const p = pid ? productById(pid) : undefined;
  const res = NextResponse.redirect(new URL(p ? `/card/${p.slug}` : "/", base), 302);
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

export function GET(req: Request) {
  const u = new URL(req.url);
  const dest = u.searchParams.get("u") ?? "";
  let host = "";
  try {
    host = new URL(dest).hostname;
  } catch {}
  if (!host || !ALLOWED.some((r) => r.test(host)) || !/^https:\/\//.test(dest)) return NextResponse.redirect(new URL("/", req.url));
  const pid = Number(u.searchParams.get("p")) || null;
  const page = (u.searchParams.get("from") ?? "").slice(0, 40) || null;
  const market = (u.searchParams.get("m") ?? "").slice(0, 4) || null;
  // An AI service reading for an answer or an index gets the page every shop's price is on (owner, 2026-12-22; lib/ai-reader.ts).
  // Everything else is as before: people and the agents that act for them go to the shop.
  if (isAiReader(req.headers)) return toOurPage(pid, req.url);
  // BUG-01 (2026-12-02): buy links go to the product page, never to the cart. The old `c=1` flag is ignored (an old link
  // keeps working, landing on the product page); only the cart feature asks tagged() for a cart link, never /go.
  // A bot still reaches the shop, untagged, so the affiliate network never counts it as our click (lib/bot-click.ts).
  const target = looksLikeBot(req.headers) ? stripAffiliateParams(dest) : tagged(dest, subId(market, page, pid));
  const res = NextResponse.redirect(target, 302);
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  // Affiliate links must be non-indexed and non-cacheable (Amazon Associates Operating Agreement, 2026-11-02).
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

// A HEAD probe (a link checker or crawler: no browser follows a link with HEAD) is answered with the same redirect but never
// tagged, so it cannot reach an affiliate network as our click.
export function HEAD(req: Request) {
  const headers = new Headers(req.headers);
  if (!isAiReader(headers)) headers.set("user-agent", "HEAD-probe bot");
  return GET(new Request(req.url, { method: "GET", headers }));
}
