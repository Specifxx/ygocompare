// Which pages mount their own banner (components/InlineAds). Every other page gets the layout's banner (components/LayoutBanner.tsx),
// so no page is left without ads (owner, 2026-12-02: "every single user must be able to see the ads"). Pure, for the tests.
export const OWN_BANNER_PREFIXES = ["/sealed", "/sets/", "/card/", "/kit/", "/kits"] as const;

export function pageOwnsBanner(path: string | null | undefined): boolean {
  const p = (path ?? "").split(/[?#]/)[0].toLowerCase() || "/";
  if (p === "/") return true;
  return OWN_BANNER_PREFIXES.some((x) => p === x || p.startsWith(x.endsWith("/") ? x : `${x}/`));
}
