import { blogPhotoUrls } from "@/content/blog/photos";

/** A guide's picture on a card: its real product photos (content/blog/photos.ts) side by side on one white plate, hotlinked from TCGplayer at 400w. */
export function BlogThumb({ slug, alt, className = "" }: { slug: string; alt: string; className?: string }) {
  const photos = blogPhotoUrls(slug).map((u) => u.replace("_in_1000x1000.jpg", "_400w.jpg"));
  if (!photos.length) return null;
  return (
    <span className={`flex aspect-[1200/630] w-full items-center justify-center gap-2 overflow-hidden bg-white p-3 ${className}`}>
      {photos.map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={src} src={src} alt={i === 0 ? alt : ""} loading="lazy" decoding="async" className="h-full min-w-0 flex-1 object-contain" />
      ))}
    </span>
  );
}
