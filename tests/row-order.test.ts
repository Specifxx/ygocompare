import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Owner, 2026-12-02: eBay, TCGplayer and Amazon are the first rows of the one table (no "Marketplaces" block below the stores), on the
// full page and in the quick view; lib/price-rows.ts `display` puts the pinned rows first and the cheapest row wears the Best price tag.
test("the table has no separate Marketplaces block: the marketplaces lead the one table", () => {
  const s = readFileSync(new URL("../src/components/PriceTable.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(s, /data-marketplaces/);
  assert.ok(s.indexOf("{marketRows.filter(tcgRows)") < s.indexOf("          {ebaySearchRow}\n"), "TCGplayer, then eBay");
  assert.match(s, /const marketRows = shown\.filter\(\(o\) => isMarket\(o\)\);/);
  assert.ok(s.indexOf("{tcgSearchRow}\n") < s.indexOf("{marketRows.filter(tcgRows)") && s.indexOf("{marketRows.filter((o) => !tcgRows(o))") < s.indexOf("{amazonRow}") && s.indexOf("{amazonRow}") < s.indexOf("{storeRows.map("), "eBay and TCGplayer, then Amazon, then the stores");
  assert.match(s, /const best = o === cheapest;/, "the Best price tag goes on the cheapest row, whichever it is");
  assert.doesNotMatch(s, /btn-amazon/);
});
