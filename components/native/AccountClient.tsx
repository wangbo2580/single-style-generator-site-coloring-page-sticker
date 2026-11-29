"use client";

import { useCallback, useEffect, useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

// The account view: signed out it asks for sign-in; signed in it shows the
// plan, this month's usage and the management links, from /api/auth/me.

type Me = {
  signed_in: boolean;
  email?: string;
  tier?: string;
  plan?: { id: string; name?: string; renews_at?: number; status?: string } | null;
  usage?: { used: number; limit: number; resets_at?: number };
};

function formatDate(ms?: number): string {
  if (!ms) return "";
  return new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

const SIGN_IN_HREF = `/api/auth/google/start?return_to=${encodeURIComponent("/account/")}`;

export function AccountClient({ strings: s }: { strings: UiStrings }) {
  const [state, setState] = useState<"loading" | "out" | "in" | "error">("loading");
  const [me, setMe] = useState<Me | null>(null);
  const [notice, setNotice] = useState<"none" | "purchase" | "pending" | "failed">("none");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { headers: { accept: "application/json" } });
      if (!res.ok) {
        setState("error");
        return;
      }
      const data = (await res.json()) as Me;
      setMe(data);
      if (data.signed_in) {
        setState("in");
        setNotice((n) => (n === "pending" && data.plan ? "purchase" : n));
      } else {
        setState("out");
      }
    } catch {
      setState("error");
    }
  }, []);

  useEffect(() => {
    void load();
    const order = new URLSearchParams(window.location.search).get("order");
    if (order === "active") setNotice("purchase");
    else if (order === "pending") setNotice("pending");
    else if (order === "failed") setNotice("failed");
  }, [load]);

  // A checkout that returns while the webhook is still in flight: poll a
  // few times so the visitor sees the plan land without reloading.
  useEffect(() => {
    if (notice !== "pending") return;
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      void load();
      if (tries >= 8) clearInterval(timer);
    }, 5000);
    return () => clearInterval(timer);
  }, [notice, load]);

  async function signOut() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      /* the session row goes either way at expiry */
    }
    setMe(null);
    setState("out");
  }

  if (state === "loading") {
    return (
      <div className="outline-card account-card">
        <p className="aside-note">{s.account.loading}</p>
      </div>
    );
  }
  if (state === "error") {
    return (
      <div className="outline-card account-card">
        <p className="aside-note">{s.account.errorGeneric}</p>
        <div className="tool-actions">
          <button
            className="btn-outline"
            type="button"
            onClick={() => {
              setState("loading");
              void load();
            }}
          >
            {s.account.retry}
          </button>
        </div>
      </div>
    );
  }
  if (state === "out") {
    return (
      <div className="outline-card account-card">
        <p className="account-lead">{s.account.signedOutLead}</p>
        <div className="tool-actions">
          <a className="btn-primary" data-shipsite-google-login href={SIGN_IN_HREF}>
            {s.account.signInCta}
          </a>
        </div>
        <p className="aside-note">{s.account.signInNote}</p>
      </div>
    );
  }
  const usage = me?.usage;
  const pct = usage && usage.limit > 0 ? Math.min(100, Math.round((usage.used / usage.limit) * 100)) : 0;
  return (
    <div className="outline-card account-card" data-state="signed-in">
      {notice === "purchase" ? (
        <p className="status-line" data-state="ok">
          {s.account.purchaseDone}
        </p>
      ) : null}
      {notice === "pending" ? <p className="aside-note">{s.account.purchasePending}</p> : null}
      {notice === "failed" ? (
        <p className="status-line" data-state="error">
          {s.account.purchaseFailed}
        </p>
      ) : null}
      <dl className="kv">
        <div className="kv-row">
          <dt>{s.account.emailLabel}</dt>
          <dd>{me?.email}</dd>
        </div>
        <div className="kv-row">
          <dt>{s.account.planLabel}</dt>
          <dd>{me?.plan ? (me.plan.name ?? me.plan.id) : s.account.freePlan}</dd>
        </div>
        {me?.plan?.renews_at ? (
          <div className="kv-row">
            <dt>{s.account.renewsOn.split("{date}")[0]}</dt>
            <dd>
              <time dateTime={new Date(me.plan.renews_at).toISOString()}>{formatDate(me.plan.renews_at)}</time>
            </dd>
          </div>
        ) : null}
        {usage ? (
          <div className="kv-row">
            <dt>{s.account.usageLabel}</dt>
            <dd>{s.account.usageOf.replace("{used}", String(usage.used)).replace("{limit}", String(usage.limit))}</dd>
          </div>
        ) : null}
      </dl>
      {usage && usage.limit > 0 ? (
        <div
          className="usage-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={usage.limit}
          aria-valuenow={usage.used}
          aria-label={s.account.usageLabel}
        >
          <div className="usage-fill" style={{ width: `${pct}%` }} />
        </div>
      ) : null}
      {usage?.resets_at ? <p className="aside-note">{s.account.refillsOn.replace("{date}", formatDate(usage.resets_at))}</p> : null}
      <div className="portal-row">
        <a className="quiet-link" href="/api/pay/portal" data-shipsite-billing-portal>
          {s.account.manageBilling}
        </a>
        <button className="btn-outline" type="button" onClick={signOut}>
          {s.account.signOut}
        </button>
      </div>
      <p className="aside-note">{s.account.cancelNote}</p>
    </div>
  );
}
