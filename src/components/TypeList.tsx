import Link from "@/components/Link";
import { SITE } from "@/site.config";
import { money, shortDate } from "@/lib/format";
import type { Hub } from "@/lib/hubs";
import { sourceNameServer } from "@/lib/sources";
import type { Release } from "@/lib/type-list";

/** Rows shown before "Show all": the releases a store still has. */
const FIRST = 12;
/** Boxes and packs go back to 2002 with 260 releases each: this many here, all of them on /sets. */
const MOST = 60;

const from = (r: Release, cents: number) => `${r.products.length > 1 ? "from " : ""}${money(cents)}`;

function Rows({ rows }: { rows: readonly Release[] }) {
  return (
    <tbody>
      {rows.map((r) => (
        <tr key={r.href}>
          <td><Link className="link" href={r.href}>{r.name}</Link></td>
          <td>{shortDate(r.on)}{r.upcoming ? " (pre-order)" : ""}</td>
          <td>{r.store ? <>{from(r, r.store.cents)}<span className="rel-at"> at {sourceNameServer(r.store)}</span></> : "—"}</td>
          <td data-label="TCGplayer">{r.marketCents ? from(r, r.marketCents) : "—"}</td>
        </tr>
      ))}
    </tbody>
  );
}

/** Not drawn on a phone, where the line above the table says which price is which. */
const Head = () => (
  <thead>
    <tr><th>Release</th><th>Released</th><th>US store price</th><th>TCGplayer market</th></tr>
  </thead>
);

/** A type's releases in order (lib/type-list.ts), under its products. The older ones wait behind a native <details>: no script. */
export function TypeInOrder({ hub, releases }: { hub: Hub; releases: readonly Release[] }) {
  const rows = releases.slice(0, MOST);
  return (
    <section id="in-order" className="scroll-mt-24" aria-labelledby="in-order-h">
      <h2 id="in-order-h" className="font-display text-xl font-bold tracking-tight sm:text-2xl">{SITE.gameShort} {hub.label.toLowerCase()} in release order</h2>
      <p className="mt-1 text-sm text-muted">Newest first.<span className="sm:hidden"> The price is the cheapest US store&rsquo;s, with TCGplayer&rsquo;s under it.</span>{releases.length > MOST ? <> The {MOST} newest of {releases.length}; <Link href="/sets" className="link">every set in order</Link>.</> : null}</p>
      <table className="rel mt-3"><Head /><Rows rows={rows.slice(0, FIRST)} /></table>
      {rows.length > FIRST && (
        <details className="rel-more">
          <summary className="btn-soft mt-4 min-h-11 px-5">Show {rows.length - FIRST} older releases</summary>
          <table className="rel"><Rows rows={rows.slice(FIRST)} /></table>
        </details>
      )}
    </section>
  );
}

export function TypeFaq({ hub, faq }: { hub: Hub; faq: readonly { q: string; a: string }[] }) {
  if (!faq.length) return null;
  return (
    <section className="max-w-3xl" aria-labelledby="type-faq-h">
      <h2 id="type-faq-h" className="mb-2 font-display text-xl font-bold tracking-tight sm:text-2xl">{SITE.gameShort} {hub.label.toLowerCase()}: questions</h2>
      {faq.map((f) => (
        <details key={f.q} className="faq"><summary>{f.q}</summary><p>{f.a}</p></details>
      ))}
    </section>
  );
}
