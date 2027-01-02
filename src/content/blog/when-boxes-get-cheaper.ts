import type { Post } from "./types";
import { storyBars, storyFigures, storyShelf, storyTimeline } from "@/lib/story";

// New-year guide, 29 Dec 2026 (owner's ask). One question: when in its life is a Yu-Gi-Oh! booster box cheapest. Every price is TCGplayer's market
// price in this site's daily history (26 Oct to 28 Dec 2026), written as a dated figure. Immortal Phoenix's date and US$4.49 pack price: Konami's
// product page; HERO Force and Maze of Machines: ICv2's release calendar, as in the release schedule post. No forecast of any price.
export const post: Post = {
  slug: "when-do-yu-gi-oh-booster-boxes-get-cheaper",
  title: "When do Yu-Gi-Oh! booster boxes get cheaper? What 2026 showed",
  description: "Glorious Victors fell from US$79 on pre-order to US$42 on release day. When 2026's Yu-Gi-Oh! boxes were cheapest, and what that means for the 2027 sets.",
  date: "2026-12-29",
  keywords: ["when do yugioh booster boxes get cheaper", "yugioh booster box price", "should i pre order yugioh booster box", "immortal phoenix booster box price", "yugioh 2027 sets", "cheapest yugioh booster box 2026"],
  html: `
<p>A Yu-Gi-Oh! booster box is usually cheapest from release day on, not on pre-order. Glorious Victors was US$79 in October, US$42 on the day it came out and US$40 two days later. Immortal Phoenix, the first set of 2027, is already moving the same way: US$119 on 6 December, US$76 on 28 December, with a month still to go.</p>
${storyShelf([
  { src: 713238, alt: "Glorious Victors booster box", href: "/card/glorious-victors-booster-box-1st-edition" },
  { src: 736402, alt: "Immortal Phoenix booster box", href: "/card/immortal-phoenix-booster-box-1st-edition" },
  { src: 711214, alt: "Magnificent Maestros display", href: "/card/magnificent-maestros-display" },
  { src: 678156, alt: "Blazing Dominion booster box", href: "/card/blazing-dominion-booster-box-1st-edition" },
  { src: 668603, alt: "Maze of Muertos booster box", href: "/card/maze-of-muertos-booster-box-1st-edition" },
])}
<p>All prices here are TCGplayer's market price, which is based on recent US sales. We save it every day, and our record starts on 26 October 2026. That covers two full releases, one set still on pre-order, and the after-life of everything older.</p>

<h2>Glorious Victors: the drop came on release day</h2>
${storyFigures([
  { show: "$79", label: "26 October, on pre-order" },
  { show: "$42", label: "4 December, release day" },
  { show: "$52", label: "28 December" },
])}
<p>For five weeks the pre-order price hardly moved. It was still US$72 on 1 December. Three days later the boxes were in people's hands, sellers were competing, and it was US$42.</p>
<p>It did not stay there. The box sat between US$40 and US$42 for the first two weeks, then went up to US$52 by 28 December. So the low point was short, and it came right after release. The shop prices for it today are in our <a href="/blog/glorious-victors-booster-box-price">Glorious Victors guide</a>.</p>

<h2>Magnificent Maestros: early buyers paid the most</h2>
<p>This one is the clearest warning of the year. The display was US$413 on 26 October. It had come down to about US$226 by its release on 13 November, and it was US$150 on 28 December. Someone who ordered in October paid more than double what the same display cost at the end of the year. What is inside, and whether a single box makes more sense, is in the <a href="/blog/magnificent-maestros-price">Magnificent Maestros guide</a>.</p>

<h2>Every main 2026 box, October to December</h2>
${storyBars("TCGplayer market price, 28 December 2026. The pale end of each bar is the price on 26 October.", [
  { label: "Magnificent Monsters display", value: 245, show: "$245", before: 273, beforeShow: "$273 on 26 October, down 10%" },
  { label: "Magnificent Maestros display", value: 150, show: "$150", before: 413, beforeShow: "$413 on 26 October, down 64%" },
  { label: "Rarity Collection 5", value: 105, show: "$105", before: 130, beforeShow: "$130 on 26 October, down 19%" },
  { label: "Maze of Muertos", value: 91, show: "$91", note: "$83 on 26 October, up 10%" },
  { label: "Chaos Origins", value: 89, show: "$89", note: "$89 on 26 October, no change" },
  { label: "Battles of Legend: Glorious Gallery", value: 70, show: "$70", before: 74, beforeShow: "$74 on 26 October, down 4%" },
  { label: "Burst Protocol", value: 58, show: "$58", before: 72, beforeShow: "$72 on 26 October, down 19%" },
  { label: "Glorious Victors", value: 52, show: "$52", before: 79, beforeShow: "$79 on 26 October, down 34%" },
  { label: "Beyond the Brave", value: 51, show: "$51", before: 58, beforeShow: "$58 on 26 October, down 13%" },
  { label: "Blazing Dominion", value: 49, show: "$49", before: 76, beforeShow: "$76 on 26 October, down 36%" },
])}
<p>Boxes are 1st Edition where the set has editions. The dearest three are not ordinary boosters: Rarity Collection 5 and the two Magnificent products are mostly reprints with a high-rarity card list, so don't compare their price per box with a normal set.</p>

<h2>Does an older box keep getting cheaper?</h2>
<p>Not always. Three things happened to the sets that came out in the first half of 2026:</p>
<ul>
<li><b>Some kept sliding.</b> {{card:678156}} came out in May and still lost a third of its price between October and December. At US$49 it is the cheapest full box of a 2026 set.</li>
<li><b>Some stood still.</b> {{card:691167}} from July was US$89 at both ends of our record.</li>
<li><b>One rose.</b> {{card:668603}} from February went from US$83 to US$91.</li>
</ul>
<p>So waiting for months is a coin toss, while waiting from pre-order to release day paid off both times we could measure it. Beyond the Brave shows a middle case: out on 9 October, it was US$58 at the end of that month, touched US$42 on 22 December and was back at US$51 on the 28th.</p>

<h2>The 2027 sets this applies to first</h2>
${storyTimeline([
  { when: "29 January 2027", title: `<a href="/card/immortal-phoenix-booster-box-1st-edition">Immortal Phoenix</a>`, text: "A 100-card booster set at a suggested US$4.49 a pack. The box was US$119 on 6 December and US$76 on 28 December.", photo: { src: 736402, alt: "Immortal Phoenix booster box" }, soon: true },
  { when: "26 February 2027", title: "Structure Deck: HERO Force, All-Foil Edition", text: "A ready-to-play deck, listed at US$30 on TCGplayer.", photo: { src: 739111, alt: "Structure Deck HERO Force All-Foil Edition" } },
  { when: "19 March 2027", title: "Maze of Machines", text: "The next booster set after that. No box price yet." },
])}
<p>Immortal Phoenix's date and pack price are on Konami's product page, and the other two dates are from <a href="https://icv2.com/articles/news/view/61069/yu-gi-oh-tcg-2026-product-release-calendar" rel="nofollow">ICv2's release calendar</a>. What came before them is in our <a href="/blog/yu-gi-oh-tcg-release-schedule-late-2026">release schedule</a>.</p>

<h2>What we'd do</h2>
<ul>
<li><b>Buying a new set to open:</b> skip the early pre-order and check the box in release week. For Immortal Phoenix that is the last days of January.</li>
<li><b>Need it on day one:</b> pre-order as late as your shop allows, and compare every shop on the <a href="/preorders">pre-orders page</a> first. The longer you leave it, the less you have paid this year.</li>
<li><b>Just want packs to open:</b> Blazing Dominion and Beyond the Brave are the cheapest full boxes from 2026, both around US$50.</li>
<li><b>Not sure a listing is fair:</b> put it into our <a href="/tools/is-this-a-good-price">price checker</a> and it will compare it with the other shops.</li>
</ul>
<p>Two releases are not a law. A set with a card everybody needs can go the other way, and shops can run out. Treat this as what happened in late 2026, not a promise about 2027.</p>
<p>The list price each box starts from is on <a href="/blog/yu-gi-oh-msrp-booster-pack-box-prices">the Yu-Gi-Oh! MSRP page</a>.</p>
`,
  faq: [
    { q: "When do Yu-Gi-Oh! booster boxes get cheaper?", a: "In late 2026 they got cheaper at release. Glorious Victors went from US$72 on 1 December to US$42 on release day, 4 December, on TCGplayer's market price." },
    { q: "Should I pre-order Immortal Phoenix?", a: "Early pre-orders have cost more so far: the box was US$119 on 6 December 2026 and US$76 on 28 December. It comes out on 29 January 2027." },
    { q: "What is the cheapest 2026 Yu-Gi-Oh! booster box?", a: "Blazing Dominion, at US$49 on TCGplayer's market price on 28 December 2026. Beyond the Brave was US$51 and Glorious Victors US$52." },
    { q: "Do old Yu-Gi-Oh! booster boxes go up in price?", a: "Some do. Between 26 October and 28 December 2026 Maze of Muertos rose from US$83 to US$91, Chaos Origins stayed at US$89 and Blazing Dominion fell from US$76 to US$49." },
  ],
};
