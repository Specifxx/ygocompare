// The launch alert where launch readers land (owner, 2027-01-01; DECISIONS.md): the home page, a guide about a coming set and that set's page.
// Until then the only sign-up stood on the pre-order page, which few of them open. Nothing from release day on: the pre-order page keeps it.
import { LaunchAlert, type LaunchPlace } from "./LaunchAlert";
import { launchAlertId, launchName, launchRowSet } from "@/lib/launch";
import { preorderSetList, sealedInSet } from "@/lib/hubs";
import { SITE } from "@/site.config";
import type { SetInfo } from "@/lib/site-types";

export function LaunchAlertRow({ set, place, className }: { set: SetInfo | null | undefined; place: Exclude<LaunchPlace, "preorder">; className?: string }) {
  const s = launchRowSet(set, place);
  if (!SITE.priceAlerts || !s || !preorderSetList().some((x) => x.id === s.id)) return null;
  const name = launchName(s, sealedInSet(s.id));
  return (
    <div className={className}>
      <LaunchAlert site={SITE.key} productId={launchAlertId(s)} what={name === s.name ? name : `the ${name}`} inStock={[]} place={place} />
    </div>
  );
}
