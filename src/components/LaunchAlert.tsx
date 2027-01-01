"use client";
// The launch alert (lib/launch.ts): one email, the day a new release is in stock in the visitor's market. A back-in-stock watch on RiftCompare's shared
// alert service, which keeps the address, confirms it and sends the mail; this site keeps nothing. Signed in, the account names the address and there is
// nothing to type, as in components/PriceAlert.tsx. Events fire on a submit only.
import { useState, type FormEvent } from "react";
import { track } from "@vercel/analytics";
import { useMarket } from "./ClientPrefs";
import { ALERT_PRIVACY, ALERT_SERVICE } from "./PriceAlertForm";
import { usePremium } from "./premium/usePremium";
import { writeStored } from "@/lib/premium-member";
import type { Market } from "@/lib/site-types";

type State = { status: "idle" | "sending" } | { status: "done"; confirm: boolean } | { status: "error"; message: string };

/** Where the form stands: the whole card on the pre-order page, one slim row everywhere else (2027-01-01). Sent with the event, so each place is read on its own. */
export type LaunchPlace = "preorder" | "home" | "guide" | "set";

/** `what` is "a booster box" or "it"; `inStock` the markets where the alert would fire at once, so it is not offered there. */
export function LaunchAlert({ site, productId, what, inStock, place = "preorder" }: { site: string; productId: string; what: string; inStock: Market[]; place?: LaunchPlace }) {
  const { market } = useMarket();
  const account = usePremium();
  const token = "info" in account ? account.info.t : null;
  const [state, setState] = useState<State>({ status: "idle" });
  if (inStock.includes(market)) return null;
  const box = `card-surface p-4 ${place === "preorder" || place === "guide" ? "max-w-3xl" : ""}`;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (String(f.get("website") ?? "")) return setState({ status: "done", confirm: true });
    setState({ status: "sending" });
    track("launch_alert_submit", { region: market, set: productId, place });
    try {
      const r = await fetch(ALERT_SERVICE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ site, productId, region: market, kind: "restock", ...(token ? { token } : { email: String(f.get("email") ?? "") }) }),
        credentials: "omit",
      });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; status?: string; error?: string };
      if (r.ok && j.ok) {
        track("alert_created", { region: market, weekly: false, from: "launch", place });
        return setState({ status: "done", confirm: j.status !== "active" });
      }
      if (token && r.status === 401) writeStored(null);
      setState({ status: "error", message: j.error || "Couldn't save your alert. Please try again." });
    } catch {
      setState({ status: "error", message: "Couldn't save your alert. Check your connection and try again." });
    }
  }

  if (state.status === "done") {
    return (
      <div role="status" className={box}>
        <p className="font-semibold">{state.confirm ? "Check your inbox to confirm." : "Done. Your alert is on."}</p>
        <p className="mt-1 text-sm text-muted">{state.confirm ? "One tap in the email we just sent turns it on." : `One email, the day ${market} stores have it.`}</p>
      </div>
    );
  }
  return (
    <form onSubmit={submit} aria-labelledby="launch-alert" className={box} data-place={place}>
      <p id="launch-alert" className="font-semibold">Email me when {what} is in stock</p>
      <div className="mt-2 flex gap-2">
        {!token && (
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            aria-label="Your email address"
            placeholder="Your email address"
            className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-surface px-4 text-base text-ink placeholder:text-muted focus:border-brand focus:outline-none"
          />
        )}
        <button type="submit" disabled={state.status === "sending"} className="btn-primary min-h-11 shrink-0">
          {state.status === "sending" ? "Saving…" : "Notify me"}
        </button>
      </div>
      <div style={{ position: "absolute", left: -10000, width: 1, height: 1, overflow: "hidden" }} aria-hidden="true">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {state.status === "error" && <p role="alert" className="mt-2 text-sm text-red-600">{state.message}</p>}
      <p className="mt-2 text-xs text-muted">
        One email, the day {market} stores have it; pre-orders don&rsquo;t count. Free, no account, and every email has a stop link. <a href={ALERT_PRIVACY} className="underline">Privacy</a>
      </p>
    </form>
  );
}
