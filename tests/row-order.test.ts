import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// BUG-02 (2026-12-02): cheapest first, whatever its source; eBay, TCGplayer and Amazon sit in a labelled Marketplaces block
// below the cheapest stores, on the full page and in the quick view; Amazon's row follows the marketplace rows there.
test("the table leads with the cheapest row and puts Amazon in the Marketplaces block below", () => {
  const s = readFileSync(new URL("../src/components/PriceTable.tsx", import.meta.url), "utf8");
  assert.match(s, /const leadRows = cheapest && shown\.includes\(cheapest\) \? \[cheapest\] : \[\];/);
  assert.match(s, /data-marketplaces/);
  assert.doesNotMatch(s, /const amazonAfter = shown/);
  assert.doesNotMatch(s, /const below = !compact && !maxRows;/);
  assert.doesNotMatch(s, /btn-amazon/);
});
