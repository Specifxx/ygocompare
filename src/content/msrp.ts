// Published US list prices (MSRP). RULE: a number goes in only when somebody published it for THAT product, with the page it came from.
// Never guessed, never converted. `worked` marks the one sum we do ourselves: the packs in a box times that pack's published price.
export interface ListPrice {
  /** TCGplayer product id. */
  id: number;
  group: string;
  cents: number;
  source: string;
  worked?: boolean;
}

const PRIDE = "https://www.phdgames.com/2026/12/15/yu-gi-oh-pride-and-soul-konami/";
const MACHINES = "https://www.phdgames.com/2026/10/29/yu-gi-oh-maze-of-machines-konami/";
const PHOENIX = "https://www.yugioh-card.com/en/products/imph/";
const GLORIOUS = "https://www.yugioh-card.com/en/products/glvi/";
const MAESTROS = "https://www.yugioh-card.com/en/products/mams/";
const BRAVE = "https://www.phdgames.com/2026/06/22/yu-gi-oh-beyond-the-brave-konami/";
const MONSTERS = "https://www.yugioh-card.com/en/products/mamo/";
const CHAOS = "https://www.phdgames.com/2026/03/24/yu-gi-oh-chaos-origins-konami/";
const GALLERY = "https://www.yugioh-card.com/en/products/blgg/";
const MUERTOS = "https://www.phdgames.com/2025/11/03/yu-gi-oh-maze-of-muertos-konami/";
const WORLDS = "https://icv2.com/articles/news/view/62404/konami-unveils-new-yu-gi-oh-tcg-limited-pack-booster-set";
const ARCV = "https://www.phdgames.com/2026/04/30/yu-gi-oh-legendary-arc-v-decks-konami/";
const MODERN = "https://www.phdgames.com/2025/11/14/yu-gi-oh-legendary-modern-decks-2026-konami/";

export const MSRP: ListPrice[] = [
  { id: 740076, group: "boxes", cents: 10776, source: PRIDE },
  { id: 736727, group: "boxes", cents: 10776, source: MACHINES },
  { id: 711263, group: "boxes", cents: 10776, source: BRAVE },
  { id: 691167, group: "boxes", cents: 10776, source: CHAOS },
  { id: 668603, group: "boxes", cents: 10776, source: MUERTOS },
  { id: 736403, group: "packs", cents: 449, source: PHOENIX },
  { id: 713237, group: "packs", cents: 449, source: GLORIOUS },
  { id: 678648, group: "packs", cents: 449, source: GALLERY },
  { id: 702319, group: "packs", cents: 499, source: WORLDS },
  { id: 715296, group: "sets", cents: 3499, source: MAESTROS },
  { id: 715291, group: "sets", cents: 3499, source: MONSTERS },
  { id: 693164, group: "sets", cents: 3199, source: ARCV },
  { id: 668392, group: "sets", cents: 3199, source: MODERN },
];
