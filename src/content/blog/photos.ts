// Guide thumbnails show real products (owner, 2026-12-18: "make sure all the guides we output have an image thumbnail of an actual
// product or card or item ... a requirement for any guide or blog we write in the future"): one to three TCGplayer product photos per
// post, hotlinked (TCGplayer's own images, never copied), by TCGplayer product id from the catalogue. EVERY post needs an entry;
// tests/blog-photos.test.ts fails a post without one. The first photo is the post's picture and its link preview (og:image). Never a
// drawn cover, a generic illustration or AI art. Ids match TCG Prices' copies of these guides (tcgcompare src/content/blog/photos.ts).
export const BLOG_PHOTOS: Record<string, number[]> = {
  "yu-gi-oh-msrp-booster-pack-box-prices": [711263, 736403, 715296],
  "when-do-yu-gi-oh-booster-boxes-get-cheaper": [713238, 736402, 711214],
  "yugioh-black-friday-2026": [713238, 711214, 668522],
  "glorious-victors-booster-box-price": [713238, 713237],
  "rarity-collection-5-booster-box-price": [668522, 694075, 668523],
  "magnificent-maestros-price": [711214, 715296],
  "how-to-spot-fake-yu-gi-oh-cards": [668522, 605103],
  "yu-gi-oh-gift-guide": [544442, 477987, 713238],
  "where-to-buy-yu-gi-oh-cards-cheapest": [713238, 668522, 711214],
  "how-much-are-my-yu-gi-oh-cards-worth": [477987, 668522],
  "yu-gi-oh-1st-edition-vs-unlimited": [713238, 658868],
  "yu-gi-oh-rarities-explained": [668522, 605103],
  "yu-gi-oh-tcg-release-schedule-late-2026": [711214, 713238, 736402],
};

export function blogPhotoUrls(slug: string): string[] {
  return (BLOG_PHOTOS[slug] ?? []).map((id) => `https://tcgplayer-cdn.tcgplayer.com/product/${id}_in_1000x1000.jpg`);
}

/** The post's picture and link preview: its first real product photo (TCGplayer's 1000×1000), never a drawn cover. */
export function blogOgPhoto(slug: string): string | undefined {
  return blogPhotoUrls(slug)[0];
}
