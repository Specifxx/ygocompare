import { RegionLine } from "@/components/RegionLine";
import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import Link from "@/components/Link";
import { SITE } from "@/site.config";
import { canon } from "@/lib/site";
import { priceOf, refCents } from "@/lib/data";
import { boosterBox, preorderSetList, sealedInSet, setAnswerInput } from "@/lib/hubs";
import { byMarket, preordersAnswer } from "@/lib/answer-lines";
import { AnswerLine } from "@/components/AnswerLine";
import { daysUntil, isPreorder, longDate, preorderPath } from "@/lib/preorders";
import { fitTitle } from "@/lib/seo-title";
import { PREORDER_COPY } from "@/content/preorders";
import { JsonLd } from "@/components/JsonLd";
import { money } from "@/lib/format";
import { shortName } from "@/lib/names";
import { imageAt } from "@/lib/image";
import { FamilyCluster } from "@/components/FamilyCluster";

export const revalidate = 21600;

// The hub: every release with its own page (/preorders/<set>), soonest first.
// It names no single set in its title, so it never competes with a release's
// own page for "<set> pre-order".
export function generateMetadata(): Metadata {
  const title = fitTitle([`${SITE.gameShort} Pre-Orders: Every Upcoming Release Compared`, `${SITE.gameShort} Pre-Orders: Upcoming Releases`, `${SITE.gameShort} Pre-Orders`]);
  return {
    title,
    description: `Every upcoming ${SITE.game} release with its release date and a page comparing every store's booster box and sealed pre-order prices, cheapest first. Updated daily.`,
    ...canon("/preorders"),
  };
}

export default function Preorders() {
  const list = preorderSetList();
  const upcoming = list.filter((s) => isPreorder(s));
  const recent = list.filter((s) => !isPreorder(s));
  const answers = upcoming.map(setAnswerInput);
  const card = (s: (typeof list)[number]) => {
    const sealed = sealedInSet(s.id);
    const box = boosterBox(sealed) ?? sealed[0];
    const stores = new Set(sealed.flatMap((p) => priceOf(p.id).offers.filter((o) => o.source !== "tcgplayer" && o.source !== "ebay").map((o) => o.source))).size;
    const days = daysUntil(s.releasedOn);
    return (
      <Link key={s.id} href={preorderPath(s)} className="card group flex min-w-0 gap-4 p-4 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-ink/25 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0">
        {box?.image ? <span className="plate block h-24 w-20 shrink-0"><img src={imageAt(box.image, "200w")!} alt={box.name} className="h-full w-full object-contain p-1.5 mix-blend-multiply" loading="lazy" /></span> : null}
        <div className="min-w-0">
          <p className="eyebrow">{isPreorder(s) ? `Out ${longDate(s.releasedOn)}${days != null && days > 0 ? ` · ${days} days` : ""}` : `Released ${longDate(s.releasedOn)}`}</p>
          <h2 className="mt-1 font-display text-lg font-bold leading-snug tracking-tight transition-colors group-hover:text-brand">{s.name} {isPreorder(s) ? "pre-orders" : "prices"}</h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            {sealed.length ? <>{sealed.length} sealed product{sealed.length === 1 ? "" : "s"} · {stores} store{stores === 1 ? "" : "s"}</> : "No store listings yet"}
            {box && refCents(box.id) ? <> · {shortName(box.name)} {money(refCents(box.id))} on TCGplayer</> : null}
          </p>
          <p className="mt-2 text-sm font-semibold text-ink">Compare every store →</p>
        </div>
      </Link>
    );
  };
  return (
    <div className="flex flex-col gap-10">
      {PREORDER_COPY.faq.length > 0 && <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: PREORDER_COPY.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />}
      <header>
        <p className="eyebrow mb-2">Pre-order tracker · updated daily</p>
        <h1 className="page-h1">{SITE.gameShort} pre-orders</h1>
        <AnswerLine className="page-sub" lines={byMarket((m) => preordersAnswer(answers, m))} />
        {PREORDER_COPY.intro && <p className="page-sub" dangerouslySetInnerHTML={{ __html: PREORDER_COPY.intro }} />}
        <RegionLine />
        <TitleAds />
      </header>
      {upcoming.length > 0 && (
        <section>
          <h2 className="mb-4 font-display text-2xl font-bold tracking-tight">Coming soon</h2>
          <div className="grid gap-3 md:grid-cols-2">{upcoming.map(card)}</div>
        </section>
      )}
      {recent.length > 0 && (
        <section>
          <h2 className="mb-4 font-display text-2xl font-bold tracking-tight">Just released</h2>
          <div className="grid gap-3 md:grid-cols-2">{recent.map(card)}</div>
        </section>
      )}
      {!list.length && <p className="text-muted">No set is in pre-order right now. <Link className="link" href="/sealed">Compare sealed prices →</Link></p>}
      <FamilyCluster cluster="cards" kind="preorder" />
      {PREORDER_COPY.faq.length > 0 && (
        <section className="max-w-3xl">
          <h2 className="mb-2 font-display text-2xl font-bold tracking-tight">Pre-order FAQ</h2>
          {PREORDER_COPY.faq.map((f) => (
            <details key={f.q} className="faq"><summary><h3 className="text-[15px] font-semibold leading-6">{f.q}</h3></summary><p>{f.a}</p></details>
          ))}
        </section>
      )}
    </div>
  );
}
