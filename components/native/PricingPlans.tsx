"use client";

import { useState } from "react";
import plansData from "../../backend/plans.json";
import type { UiStrings } from "@/lib/ui-strings";

// The plan cards. The sold numbers come from backend/plans.json — the same
// file /api/pay/plan serves — so the page and the backend cannot drift.

type PlanDef = {
  id: string;
  name: string;
  interval: string;
  price_usd: number;
  monthly_equivalent_usd?: number;
  cloud_generations_per_month: number;
  per_page_usd: number;
  commercial_use: boolean;
  book_export: boolean;
};

const PLANS = plansData.plans as PlanDef[];

function money(n: number): string {
  return Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`;
}

function savePercent(monthly: PlanDef, yearly: PlanDef): number {
  return Math.round((1 - yearly.price_usd / (monthly.price_usd * 12)) * 100);
}

function byId(id: string): PlanDef {
  const plan = PLANS.find((p) => p.id === id);
  if (!plan) throw new Error(`plan missing: ${id}`);
  return plan;
}

function FreeCard({ s }: { s: UiStrings }) {
  return (
    <article className="outline-card plan-card">
      <h3 className="plan-name">{s.pricing.freeLabel}</h3>
      <div className="plan-price">
        <span className="price-big">$0</span>
        <span className="price-unit">{s.pricing.perMonth}</span>
      </div>
      <ul className="plan-features">
        <li>{s.pricing.featPhoto}</li>
        <li>{s.pricing.featNoWatermark}</li>
        <li>{s.pricing.freeNoGens}</li>
      </ul>
      <div className="plan-cta">
        <a className="btn-outline" href="/photo-to-coloring-page/">
          {s.pricing.freeCta}
        </a>
      </div>
    </article>
  );
}

function PaidCard({ s, plan, yearly, desc, popular }: { s: UiStrings; plan: PlanDef; yearly: PlanDef; desc: string; popular: boolean }) {
  const save = savePercent(plan, yearly);
  return (
    <article className={popular ? "outline-card plan-card is-popular" : "outline-card plan-card"}>
      <h3 className="plan-name">
        {plan.name}
        {popular ? <span className="popular-tag">{s.pricing.recommended}</span> : null}
      </h3>
      <div className="plan-price" data-view="monthly">
        <span className="price-big">{money(plan.price_usd)}</span>
        <span className="price-unit">{s.pricing.perMonth}</span>
      </div>
      <div className="plan-price" data-view="yearly">
        <span className="price-big">{money(yearly.monthly_equivalent_usd ?? plan.price_usd)}</span>
        <span className="price-unit">{s.pricing.perMonth}</span>
      </div>
      <p className="price-note" data-view="yearly">
        {s.pricing.billedYearly.replace("{y}", money(yearly.price_usd))} · {s.pricing.saveYearly.replace("{p}", String(save))}
      </p>
      {desc ? <p className="plan-desc">{desc}</p> : null}
      <ul className="plan-features">
        <li>{s.pricing.featGensMonthly.replace("{n}", String(plan.cloud_generations_per_month))}</li>
        <li>{s.pricing.perPage.replace("{p}", money(plan.per_page_usd))}</li>
        <li>{s.pricing.featNoWatermark}</li>
        <li>{s.pricing.featPrintPdf}</li>
        <li>{plan.commercial_use ? s.pricing.featCommercial : s.pricing.featPersonal}</li>
        {plan.book_export ? <li>{s.pricing.featBookExport}</li> : null}
      </ul>
      <div className="plan-cta">
        <a className="btn-primary" data-view="monthly" href={`/api/pay/checkout?plan=${plan.id}`} data-shipsite-checkout data-product={plan.id}>
          {s.pricing.choosePlan.replace("{plan}", plan.name)}
        </a>
        <a
          className="btn-primary"
          data-view="yearly"
          href={`/api/pay/checkout?plan=${yearly.id}`}
          data-shipsite-checkout
          data-product={yearly.id}
        >
          {s.pricing.choosePlan.replace("{plan}", plan.name)}
        </a>
      </div>
    </article>
  );
}

export function PricingPlans({ strings, items }: { strings: UiStrings; items?: ReadonlyArray<{ title: string; body: string }> }) {
  const [billing, setBilling] = useState<"monthly" | "yearly">(plansData.billing_default === "yearly" ? "yearly" : "monthly");
  const s = strings;
  const itemBody = (prefix: string) =>
    items?.find((i) => i.title.startsWith(prefix) && !i.title.toLowerCase().includes("yearly"))?.body ?? "";
  return (
    <div className="plans-block">
      <div
        className="billing-toggle"
        role="group"
        aria-label={`${s.pricing.billingMonthly} / ${s.pricing.billingAnnual}`}
      >
        <button type="button" aria-pressed={billing === "monthly"} onClick={() => setBilling("monthly")}>
          {s.pricing.billingMonthly}
        </button>
        <button type="button" aria-pressed={billing === "yearly"} onClick={() => setBilling("yearly")}>
          {s.pricing.billingAnnual}
        </button>
      </div>
      <div className="plan-grid" data-billing={billing}>
        <FreeCard s={s} />
        <PaidCard s={s} plan={byId("starter")} yearly={byId("starter_yearly")} desc={itemBody("Starter")} popular />
        <PaidCard s={s} plan={byId("seller")} yearly={byId("seller_yearly")} desc={itemBody("Seller")} popular={false} />
      </div>
      <div className="portal-row">
        <span className="aside-note">{s.pricing.alreadySubscribed}</span>
        <a className="quiet-link" href="/api/pay/portal" data-shipsite-billing-portal>
          {s.pricing.manageBilling}
        </a>
      </div>
      <p className="aside-note">
        {s.pricing.billingNote}{" "}
        <a className="quiet-link" href="/refund-policy/">
          {s.pricing.refundLink}
        </a>
      </p>
    </div>
  );
}
