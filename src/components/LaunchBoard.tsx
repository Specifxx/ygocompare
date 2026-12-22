"use client";
// The launch board (lib/launch.ts): for each product of a new release, the stores in the visitor's market that have it, the ones that sold out and the
// cheapest. The page is one copy for everyone, so the server passes every market's rows and the market is picked in the browser.
import Link from "./Link";
import { useMarket } from "./ClientPrefs";
import { money } from "@/lib/format";
import { CURRENCY, type Market } from "@/lib/site-types";
import type { LaunchRow } from "@/lib/launch";

export function LaunchBoard({ setName, rows, day }: { setName: string; rows: Partial<Record<Market, LaunchRow[]>>; day: string | null }) {
  const { market } = useMarket();
  const mine = rows[market];
  if (!mine) return null;
  return (
    <section aria-labelledby="launch-board">
      <h2 id="launch-board" className="text-2xl font-bold">Who has {setName} in stock</h2>
      <p className="mt-1 text-sm text-muted">{market} stores, checked {day ?? "today"}. Stock moves fast in the first weeks.</p>
      <table className="mt-3 w-full max-w-3xl text-sm">
        <thead className="text-xs text-muted">
          <tr>
            <th className="py-2 pr-3 text-left font-medium">Product</th>
            <th className="py-2 pr-3 text-right font-medium">Stores in stock</th>
            <th className="py-2 pr-3 text-right font-medium">Sold out</th>
            <th className="py-2 text-right font-medium">Cheapest store</th>
          </tr>
        </thead>
        <tbody>
          {mine.map((r) => (
            <tr key={r.slug} className="border-t border-line">
              <td className="py-2.5 pr-3"><Link className="link" href={`/card/${r.slug}`}>{r.name}</Link></td>
              <td className="py-2.5 pr-3 text-right tabular-nums">{r.inStock}</td>
              <td className="py-2.5 pr-3 text-right tabular-nums text-muted">{r.soldOut}</td>
              <td className="py-2.5 text-right font-semibold tabular-nums">{r.cents ? money(r.cents, CURRENCY[market]) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
