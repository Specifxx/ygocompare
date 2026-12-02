// "Every single user must be able to see the ads" (owner, 2026-12-02): signed-in members, Premium members and every page, the
// account, Premium, sign-in, collection, watches and giveaway pages included. Sources only, so it runs without React or a database.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { pageOwnsBanner } from "../src/lib/ad-pages";

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const code = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

test("no page is ad-free: the gate and its path list are gone and the layout mounts every ad unwrapped", () => {
  assert.ok(!existsSync(new URL("../src/components/AdRouteGate.tsx", import.meta.url)), "AdRouteGate is deleted");
  assert.ok(!existsSync(new URL("../src/lib/ad-free-paths.ts", import.meta.url)), "ad-free-paths is deleted");
  const layout = code(src("src/app/layout.tsx"));
  assert.doesNotMatch(layout, /AdRouteGate|adFreePath/);
  for (const unit of ["<LayoutBanner", "<GutterAds", "<DockAds", "<HeavyPopups"]) assert.ok(layout.includes(unit), `${unit} is in the root layout`);
});

test("pages without their own banner get the layout's; pages with one do not get two", () => {
  for (const p of ["/premium", "/account", "/account/profile", "/login", "/collection", "/watches", "/giveaway", "/about", "/blog/x", "/premiums"]) assert.equal(pageOwnsBanner(p), false, p);
  for (const p of ["/", "/sealed", "/sealed/booster-box", "/sets/x", "/card/x", "/kit/x", "/kits", "/kits/grade/hg"]) assert.equal(pageOwnsBanner(p), true, p);
});

test("no ad depends on who is visiting: no session, member or Premium read in any ad component", () => {
  for (const f of ["LayoutBanner", "InlineAds", "GutterAds", "DockAds", "heavy/HeavyAds"]) {
    assert.doesNotMatch(code(src(`src/components/${f}.tsx`)), /premium|isMember|usePremium|useSession|useAccount|data-adfree/i, `${f} does not read who the visitor is`);
  }
});
