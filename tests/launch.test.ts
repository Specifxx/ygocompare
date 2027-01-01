// A release's launch alert and launch board on its pre-order page (lib/launch.ts; 2026-12-22).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildAlertFeed, launchPrices } from "../src/lib/alert-feed";
import { priceOf, sets } from "../src/lib/data";
import { sealedInSet } from "../src/lib/hubs";
import { guideLaunchSet, launchRowSet, launchAlertId, launchBoardRows, launchName, launchProducts, shipsNow } from "../src/lib/launch";
import { inPreorderWindow, isPreorder } from "../src/lib/preorders";
import type { Offer, SetInfo } from "../src/lib/site-types";

const offer = (o: Partial<Offer>): Offer => ({ source: "shop", market: "US", currency: "USD", cents: 10000, inStock: true, url: "https://x.example", title: "x", ...o });
const kinds = (...t: string[]) => t.map((sealedType) => ({ sealedType }));

test("the alert waits for the booster boxes, or for the release's own kind of product, and is named after it", () => {
  assert.deepEqual(launchProducts(kinds("Booster Box", "Booster Box", "Booster Pack")), kinds("Booster Box", "Booster Box"));
  assert.deepEqual(launchProducts(kinds("Structure Deck", "Structure Deck", "Other")), kinds("Structure Deck", "Structure Deck"));
  assert.deepEqual(launchProducts([]), []);
  assert.equal(launchName({ name: "Immortal Phoenix" }, kinds("Booster Box", "Booster Pack")), "Immortal Phoenix booster box");
  assert.equal(launchName({ name: "Structure Deck: HERO Force" }, kinds("Structure Deck")), "Structure Deck: HERO Force");
  assert.match(launchAlertId({ slug: "immortal-phoenix" }), /^launch:[a-z0-9-]+$/, "the shared alert service takes letters, digits, dots, colons and dashes");
});

test("a pre-order, a stale row and a sold-out one do not ship now", () => {
  assert.ok(shipsNow(offer({})));
  for (const o of [offer({ preorder: true }), offer({ stale: true }), offer({ inStock: false })]) assert.ok(!shipsNow(o));
});

test("the board counts stores, each once, and names the cheapest that ships now", () => {
  const box = [
    offer({ source: "tcgplayer", cents: 9000 }),
    offer({ source: "ebay", cents: 100 }),
    offer({ source: "a", cents: 12000 }),
    offer({ source: "a", cents: 12500 }),
    offer({ source: "a", inStock: false }),
    offer({ source: "b", inStock: false, cents: 11000 }),
    offer({ source: "c", preorder: true, cents: 8000 }),
    offer({ source: "d", market: "AU", currency: "AUD", cents: 20000 }),
  ];
  const rows = launchBoardRows("Set One", [
    { slug: "set-one-booster-box", name: "Set One Booster Box [1st Edition]", offers: box },
    { slug: "set-one-booster-pack", name: "Set One Booster Pack", offers: [] },
  ]);
  const pack = { slug: "set-one-booster-pack", name: "Booster Pack", inStock: 0, soldOut: 0, cents: null };
  assert.deepEqual(rows.US, [{ slug: "set-one-booster-box", name: "Booster Box [1st Edition]", inStock: 1, soldOut: 1, cents: 12000 }, pack]);
  assert.deepEqual(rows.AU?.[1], pack, "every market lists the same products, so changing country moves nothing");
  assert.deepEqual(Object.keys(rows).sort(), ["AU", "US"], "a market where no store ever had one has no board");
});

test("the feed carries a release's alert once it is out and in stock, never while it is a pre-order", () => {
  const { items } = buildAlertFeed();
  for (const s of sets()) {
    const item = items[launchAlertId(s)];
    const open = inPreorderWindow(s) && Object.keys(launchPrices(s)).length > 0;
    assert.equal(!!item, open, s.name);
    if (isPreorder(s)) assert.equal(item, undefined, `${s.name} is not out`);
    if (item) assert.match(item.u, /^\/(preorders|sets)\/[a-z0-9-]+$/);
  }
  const out = sets().find((s) => !isPreorder(s) && launchProducts(sealedInSet(s.id)).some((p) => priceOf(p.id).offers.some(shipsNow)))!;
  assert.ok(Object.keys(launchPrices(out)).length);
  assert.deepEqual(launchPrices({ ...out, upcoming: true } as SetInfo), {});
});

test("both blocks wait for the end of Google's freeze, and a stale search address finds the search", async () => {
  const page = readFileSync("src/app/preorders/[slug]/page.tsx", "utf8");
  assert.match(page, /const launch = afterFreeze\(\);/);
  assert.match(page, /\{launch && !pre && <LaunchBoard /);
  assert.match(page, /\{launch && SITE\.priceAlerts && <LaunchAlert /);
  const rules = await ((await import("../next.config.js" as string)).default as { redirects: () => Promise<{ source: string; destination: string }[]> }).redirects();
  assert.equal(rules.find((r) => r.source === "/search")?.destination, "/sealed");
  assert.match(readFileSync("src/components/SealedSearch.tsx", "utf8"), /URLSearchParams\(window\.location\.search\)\.get\("q"\)/);
});

test("the sign-up row stands on the home page, a coming set's guides and its set page, until release day", () => {
  const s = { name: "Immortal Phoenix", upcoming: true, releasedOn: "2027-01-29" };
  for (const place of ["home", "guide", "set"] as const) {
    assert.equal(launchRowSet(s, place, "2027-01-09"), s);
    assert.equal(launchRowSet({ ...s, upcoming: false }, place, "2027-01-29"), null, "the pre-order page has it from release day");
  }
  assert.equal(launchRowSet(s, "home", "2026-11-30"), null, "too far off for the home page");
  assert.equal(launchRowSet(s, "set", "2026-11-30"), s);
  assert.equal(launchRowSet(null, "home"), null);
  assert.equal(guideLaunchSet("Immortal Phoenix card list", [s], "2027-01-09"), s);
  assert.equal(guideLaunchSet("Which box to buy", [s], "2027-01-09"), null);
  const home = readFileSync("src/app/page.tsx", "utf8");
  assert.ok(home.indexOf("<LaunchAlertRow") > home.indexOf("<HomeMoving"), "under the prices, never above them");
  for (const f of ["src/app/blog/[slug]/page.tsx", "src/app/sets/[slug]/page.tsx"]) assert.match(readFileSync(f, "utf8"), /<LaunchAlertRow set=/);
});
