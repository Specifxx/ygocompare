import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HIDDEN_FROM_GOOGLE, SITE_ROBOTS } from "../src/lib/google-site";
import robots from "../src/app/robots";

// One site per game in Google (owner, 2026-12-28; lib/google-site.ts, DECISIONS.md).
test("the whole-site switch speaks to Google alone", () => {
  assert.equal(HIDDEN_FROM_GOOGLE, true);
  assert.deepEqual(SITE_ROBOTS, { index: true, follow: true, googleBot: "none" });
  assert.match(readFileSync("src/app/layout.tsx", "utf8"), /robots: SITE_ROBOTS,/);
});

test("Google can still read the pages, or it would never see the tag; no page asks it back in", () => {
  const all = (robots().rules as { userAgent: string | string[]; disallow: string | string[] }[]).find((r) => r.userAgent === "*")!;
  assert.ok(![all.disallow].flat().includes("/"));
  assert.doesNotMatch(readFileSync("src/lib/robots-meta.ts", "utf8"), /googleBot: \{ index: true/);
});

test("the Google-only tag never spells out noindex: Brave (Claude's search) drops a page whose <head> holds the word", () => {
  const files = ["src/lib/google-site.ts", "src/lib/robots-meta.ts"];
  for (const f of files) {
    const code = readFileSync(f, "utf8").split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
    assert.match(code, /googleBot: "none"/, f);
    assert.doesNotMatch(code, /googleBot: \{ index: false|name="googlebot" content="noindex/, f);
  }
});
