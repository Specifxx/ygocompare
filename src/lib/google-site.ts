import type { Metadata } from "next";

// WHOLE-SITE SWITCH FOR GOOGLE (owner, 2026-12-28, "one site per game"; DECISIONS.md). TCG Prices is the one site that shows Google our Yu-Gi-Oh! prices.
// true: every page says noindex to Googlebot by name (app/layout.tsx) and stays open to every other engine, assistant and visitor.
// The sitemap keeps its list, so Bing and the rest lose nothing and Google reads the tag sooner. To undo: false.
export const HIDDEN_FROM_GOOGLE: boolean = true;

/** The site's default robots tag; a page with its own (robotsFor, or a noindex) replaces the whole object. */
// "none" is Google's own word for noindex, nofollow, and it is written that way on purpose (2027-01-01): Brave, whose search answers for
// Claude, finds pages through its browser and drops any page whose <head> holds the letters "noindex", whoever they are addressed to
// (brave/web-discovery-project, "no-index check"). So never spell it out here. DECISIONS.md, 2027-01-01.
export const SITE_ROBOTS: Metadata["robots"] = HIDDEN_FROM_GOOGLE
  ? { index: true, follow: true, googleBot: "none" }
  : { googleBot: { "max-image-preview": "large", "max-snippet": -1 } };
