"use client";

// The billing toggle and the plan cards. Both billing views stay in the HTML;
// the toggle only switches which set shows. Paid plans are not open yet (the
// site launches free-first), so their calls to action keep the button's shape
// and say Coming soon instead of carrying a checkout link.
import { useState } from "react";
import { RichText } from "./Section";
import { uiStringsFor } from "../../lib/ui-strings";

export type PlanCard = {
  id: string;
  name: string;
  billing: "monthly" | "yearly";
  /** Shown in both billing views (the free card has no billing period). */
  both?: boolean;
  /** Who the plan is for — the approved copy from the plans section. */
  blurb?: string;
  priceLine: string;
  priceNote: string;
  billedLine?: string;
  saveLine?: string;
  flag?: string;
  features: string[];
  comingSoon?: boolean;
  ctaHref?: string;
  ctaLabel?: string;
};

export default function BillingPlans({ plans, lang }: { plans: PlanCard[]; lang?: string }) {
  const s = uiStringsFor(lang);
  const [view, setView] = useState<"monthly" | "yearly">("monthly");
  const shown = plans.filter((plan) => plan.both || plan.billing === view);
  return (
    <div className="plans-wrap">
      <fieldset className="billing-toggle">
        <legend className="visually-hidden">Billing period</legend>
        <label>
          <input
            type="radio"
            name="billing"
            value="monthly"
            checked={view === "monthly"}
            onChange={() => setView("monthly")}
          />
          <span>{s.pricing.monthly}</span>
        </label>
        <label>
          <input
            type="radio"
            name="billing"
            value="yearly"
            checked={view === "yearly"}
            onChange={() => setView("yearly")}
          />
          <span>
            {s.pricing.yearly} <em className="toggle-note">{s.pricing.twoMonthsFree}</em>
          </span>
        </label>
      </fieldset>

      <div className="plans-grid" data-view={view}>
        {shown.map((plan) => (
          <article key={plan.id} className={`plan-card${plan.flag === "Most popular" ? " is-featured" : ""}`}>
            {plan.flag ? <p className="plan-flag">{plan.flag}</p> : null}
            <h2 className="plan-name">{plan.name}</h2>
            {plan.blurb ? <p className="plan-for"><RichText text={plan.blurb} /></p> : null}
            <p className="price-row">
              <span className="price-big">{plan.priceLine}</span>
              <span className="price-unit">{plan.priceNote}</span>
            </p>
            {plan.billedLine ? <p className="price-billed">{plan.billedLine}</p> : null}
            {plan.saveLine ? <p className="price-save">{plan.saveLine}</p> : null}
            <ul className="plan-features">
              {plan.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
            {plan.ctaHref ? (
              <a className="btn-primary plan-cta" href={plan.ctaHref}>
                {plan.ctaLabel}
              </a>
            ) : (
              <button
                type="button"
                className="btn-primary plan-cta"
                aria-disabled="true"
                title="Plans open soon"
              >
                {s.pricing.comingSoon}
              </button>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
