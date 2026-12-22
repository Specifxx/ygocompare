// 2026-12-22: 167 European shops were read once with this rule. Nine rows on our pages were another language's print, four of them the lowest
// price in Europe: a French Retro Pack 2 pack, the Italian Battles of Legend: Terminal Revenge box, the German Duel Overload Box and 2020 Tin.
import { test } from "node:test";
import assert from "node:assert/strict";
import { foreignPrint, isForeignOption, type ShopifyProduct } from "@/lib/import/shopify";

const listing = (title: string, variants: { title: string; sku?: string }[], body_html = ""): ShopifyProduct =>
  ({ id: 1, title, handle: "x", tags: [], product_type: "", body_html, variants: variants.map((v, i) => ({ id: i + 1, price: "10.00", available: true, ...v })) }) as ShopifyProduct;
const one = [{ title: "Default Title" }];

test("an option in another language is not the English product", () => {
  // fireanddice.it's only option on the Terminal Revenge box, cardhome's, eldartcg's, pokemillon.com's, breakthecase.de's.
  for (const t of ["Italian / Normal", "Deutsch / Near Mint / Erstauflage", "Français / Near Mint / Régulière", "Japonés", "Deutsch", "Portuguese / Near Mint / 1st-Edition"]) assert.ok(isForeignOption(t), t);
  for (const t of ["Default Title", "Englisch", "English / Normal", "Anglais / Near Mint / Première Édition", "Inglés", "Deutsch / Englisch", "1st Edition", "Booster Box", "Near Mint", null]) assert.equal(isForeignOption(t), false, String(t));
});

test("the page's label or the article number names the print, and English anywhere wins", () => {
  // tradingcardsxxx.fr, €3.90: the lowest Retro Pack 2 pack in Europe was the French one.
  assert.equal(foreignPrint(listing("Yu-Gi-Oh! Booster de 9 cartes : Retro Pack 2", one, "<p>Langue : Française</p>")), "label");
  // peer-online.de: "DE" sits in the middle of the title, the label settles it.
  assert.equal(foreignPrint(listing("Yu-Gi-Oh! Duel Overload Box DE, 6 Booster, 1. Auflage", one, "<li>Sprache: Deutsch</li>")), "label");
  // collector-expert.de: nothing but the article number says so.
  assert.equal(foreignPrint(listing("Yu-Gi-Oh! 2020 Tin of the Lost Memories Box 1. Auflage", [{ title: "Default Title", sku: "YGO-TOLM-TIN-DE" }])), "sku");
  // "-ES" is an Expansion Set elsewhere, and one article number of two is not enough.
  assert.equal(foreignPrint(listing("Rarity Collection 5 Display", [{ title: "Default Title", sku: "RA05-ES" }])), undefined);
  assert.equal(foreignPrint(listing("Rarity Collection 5 Display", [{ title: "A", sku: "RA05-DE" }, { title: "B", sku: "RA05" }])), undefined);
  // The title or an option says English: the page's words are about something else.
  assert.equal(foreignPrint(listing("Rarity Collection 5 Display (English)", one, "<p>Sprache: Deutsch</p>")), undefined);
  assert.equal(foreignPrint(listing("Rarity Collection 5 Display", [{ title: "Deutsch" }, { title: "Englisch" }], "<p>Sprache: Deutsch</p>")), undefined);
  assert.equal(foreignPrint(listing("Rarity Collection 5 Display", one, "<p>24 Booster</p>")), undefined);
});
