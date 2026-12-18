import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// SiteTakeover is a client component; its ordering rule is checked from the source (cases, then boxes, then the rest).
test("takeover tiles: cases first, then booster boxes, then the rest in popularity order", async () => {
  const src = readFileSync(new URL("../src/components/SiteTakeover.tsx", import.meta.url), "utf8");
  const body = src.slice(src.indexOf("const CASE"), src.indexOf("const live = new Map"));
  const fn = new Function(`${body.replace(/export /g, "").replace(/<T extends \{ name: string \}>\(tiles: T\[\]\): T\[\]/, "(tiles)").replace(/\(n: string\)/, "(n)")}; return boxesFirst;`)() as (t: { name: string }[]) => { name: string }[];
  const names = ["Rarity Collection 5 Tin", "Phantom Nightmare Booster Box", "Alliance Insight Booster Case (12 Boxes)", "Structure Deck: Blue-Eyes", "Legacy of Destruction Booster Box"];
  assert.deepEqual(fn(names.map((name) => ({ name }))).map((t) => t.name), [
    "Alliance Insight Booster Case (12 Boxes)",
    "Phantom Nightmare Booster Box",
    "Legacy of Destruction Booster Box",
    "Rarity Collection 5 Tin",
    "Structure Deck: Blue-Eyes",
  ]);
});
