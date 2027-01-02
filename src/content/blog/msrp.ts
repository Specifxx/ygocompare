import type { Post } from "./types";

// Buyer question: what should a Yu-Gi-Oh! box cost? Pack and boxed-set prices are Konami's own product pages where it prints one; core set displays are a US distributor's listings.
// The list prices and their sources are src/content/msrp.ts; the tables and the counts are drawn from today's shop prices (lib/msrp-table.ts).
export const post: Post = {
  slug: "yu-gi-oh-msrp-booster-pack-box-prices",
  title: "Yu-Gi-Oh! MSRP: what booster packs, boxes and sets should cost",
  description: "Most new Yu-Gi-Oh! booster packs have an MSRP of $4.49, so a 24-pack box is $107.76. Konami list prices beside what US stores charge today.",
  date: "2027-01-02",
  keywords: ["yugioh msrp", "yugioh booster box msrp", "yugioh booster pack price", "yugioh booster pack msrp 2026", "immortal phoenix msrp", "magnificent maestros msrp"],
  html: `
<p>Most new Yu-Gi-Oh! TCG booster packs have a US list price (MSRP) of <b>$4.49</b>. A core set's booster box holds 24 packs, so its list price is <b>$107.76</b>. Few people pay it: of the booster boxes below, {{msrpcount:boxes}}. A Yu-Gi-Oh! box sold at full list price is usually a box you can find cheaper.</p>

<h2>Core set booster boxes</h2>
<p>"In stock from" is the lowest price at a US store that has the box today, before shipping. A set that is not out yet may show no store.</p>
{{msrp:boxes}}
<p>Boxes got cheaper around release in late 2026, when stores were all selling the same set at once. <a href="/blog/when-do-yu-gi-oh-booster-boxes-get-cheaper">When do Yu-Gi-Oh! booster boxes get cheaper?</a> follows that week by week.</p>

<h2>Booster packs</h2>
<p>The price is the same for most packs, but the number of cards is not. Glorious Victors has seven cards a pack and Battles of Legend: Glorious Gallery has five, both at $4.49. Compare the cards as well as the price.</p>
{{msrp:packs}}

<h2>Boxed sets and decks</h2>
<p>Magnificent Maestros and Magnificent Monsters are small boxes of three five-card packs at $34.99. The Legendary deck sets are $31.99 and come ready to play, so they are the better buy for somebody who wants to sit down with a deck.</p>
{{msrp:sets}}

<h2>What the list price is good for</h2>
<ul>
<li><b>Checking a pre-order.</b> For a core box, anything over $107.76 before release is a bet that the set will be scarce.</li>
<li><b>Spotting a big-box markup.</b> If one pack costs more than $4.49, buy it somewhere else or buy the box.</li>
<li><b>Judging older product.</b> Here it stops helping. A box that is out of print sells for what collectors will pay, and its old list price tells you nothing.</li>
</ul>

<h2>Where these prices come from</h2>
<p>Konami prints a suggested price on some product pages: <a href="https://www.yugioh-card.com/en/products/imph/" rel="nofollow">Immortal Phoenix</a>, <a href="https://www.yugioh-card.com/en/products/glvi/" rel="nofollow">Glorious Victors</a>, <a href="https://www.yugioh-card.com/en/products/blgg/" rel="nofollow">Glorious Gallery</a>, <a href="https://www.yugioh-card.com/en/products/mams/" rel="nofollow">Magnificent Maestros</a> and <a href="https://www.yugioh-card.com/en/products/mamo/" rel="nofollow">Magnificent Monsters</a>. Core set boxes and the Legendary decks are from a US distributor's listings, such as <a href="https://www.phdgames.com/2026/12/15/yu-gi-oh-pride-and-soul-konami/" rel="nofollow">Pride and Soul</a> and <a href="https://www.phdgames.com/2026/06/22/yu-gi-oh-beyond-the-brave-konami/" rel="nofollow">Beyond the Brave</a>, and the World Championship pack is from <a href="https://icv2.com/articles/news/view/62404/konami-unveils-new-yu-gi-oh-tcg-limited-pack-booster-set" rel="nofollow">ICv2</a>. All are US dollars before tax. Where we could not find a published price, the product is left out.</p>
`,
  faq: [
    { q: "What is the MSRP of a Yu-Gi-Oh! booster box?", a: "$107.76 in the US for a core set box of 24 packs, which is $4.49 a pack." },
    { q: "How much is a Yu-Gi-Oh! booster pack?", a: "Most new packs have a US list price of $4.49. The number of cards differs: seven in Glorious Victors, five in Battles of Legend: Glorious Gallery." },
    { q: "How much is Magnificent Maestros at MSRP?", a: "$34.99 in the US for a box of three five-card packs." },
    { q: "Should I pay MSRP for a Yu-Gi-Oh! box?", a: "Usually not. Core set boxes are often sold below list price once the set is out, so compare stores first." },
  ],
};
