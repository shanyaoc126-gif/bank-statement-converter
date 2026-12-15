"use client";

import { useState } from "react";

import type { UiStrings } from "@/lib/ui-strings";

// The pricing page's plan cards. The cards' words come from the approved copy
// (content/pricing.json sections.plans.items, passed in by the page); the
// monthly/yearly toggle only switches which set of cards is visible. The site
// launches free-first, so paid plans show a "coming soon" line instead of a
// checkout control.

export type PlanCard = {
  id: string;
  name: string;
  priceLine: string;
  body: string;
  free?: boolean;
  yearly?: boolean;
  pack?: boolean;
  recommended?: boolean;
};

function priceParts(priceLine: string): { amount: string; per: string | null } {
  const match = /^(\S+)\s+(.+)$/.exec(priceLine.trim());
  if (!match) return { amount: priceLine.trim(), per: null };
  return { amount: match[1], per: match[2] };
}

export function PricingPlans({ plans, strings: t }: { plans: PlanCard[]; strings: UiStrings }) {
  const [period, setPeriod] = useState<"monthly" | "annual">("monthly");
  const visible = plans.filter(
    (plan) => plan.free || plan.pack || (period === "monthly" ? !plan.yearly : plan.yearly),
  );
  return (
    <>
      <div className="ss-period" role="group" aria-label={t.billingLabel}>
        <button type="button" aria-pressed={period === "monthly"} onClick={() => setPeriod("monthly")}>
          {t.billingMonthly}
        </button>
        <button type="button" aria-pressed={period === "annual"} onClick={() => setPeriod("annual")}>
          {t.billingAnnual}
        </button>
      </div>
      <div className="ss-plans">
        {visible.map((plan) => {
          const price = priceParts(plan.priceLine);
          return (
            <article key={plan.id} className={plan.recommended ? "ss-plan is-recommended" : "ss-plan"}>
              <div className="ss-plan-head">
                <h3>{plan.name}</h3>
                {plan.recommended ? <span className="ss-plan-flag">{t.planRecommended}</span> : null}
              </div>
              <div>
                <div className="ss-plan-price">{price.amount}</div>
                {price.per ? <div className="ss-plan-per">{price.per}</div> : null}
              </div>
              <p className="ss-plan-body">{plan.body}</p>
              {plan.free ? (
                <a className="ss-primary" href="/">{t.freePlanCta}</a>
              ) : (
                <p className="ss-plan-soon">
                  <b>{t.planComingSoon}.</b> {t.planComingSoonNote}
                </p>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
