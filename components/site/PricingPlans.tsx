"use client";

import { useEffect, useState } from "react";

import { track } from "@/lib/shipsite-events";
import { type UiStrings } from "@/lib/ui-strings";

// The pricing page's plan cards. The cards' words come from the approved copy
// (content/pricing.json sections.plans.items, passed in by the page); the
// monthly/yearly toggle only switches which set of cards is visible.
//
// The site launches free-first (lib/site-config.json records the approved
// plan), so every paid card shows a "Coming soon" line and the page carries
// no checkout control and calls no pay route. The Worker-side checkout is
// fully implemented in backend/pay-waffo.mjs (tester-allowlisted Waffo test
// checkout, orders, grants) and proven offline by scripts/offline-waffo.mjs;
// a Buy control only ever renders once the platform's free-first change
// turns payments on. The pricing_card_viewed funnel event below is emitted
// now so the pricing→purchase funnel measures from today.

export type PlanCard = {
  id: string;
  name: string;
  priceLine: string;
  body: string;
  free?: boolean;
  yearly?: boolean;
  pack?: boolean;
  recommended?: boolean;
  /** Backend tier id (backend/pay-waffo.mjs PAY_TIERS) when the card is paid. */
  tier?: string;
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

  useEffect(() => {
    track("pricing_card_viewed", {
      surface: "pricing_page",
      tiers: plans.filter((p) => p.tier).map((p) => p.tier),
    });
    // The card list is the page's own approved copy; it does not change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
        {visible.map((card) => {
          const price = priceParts(card.priceLine);
          return (
            <article key={card.id} className={card.recommended ? "ss-plan is-recommended" : "ss-plan"}>
              <div className="ss-plan-head">
                <h3>{card.name}</h3>
                {card.recommended ? <span className="ss-plan-flag">{t.planRecommended}</span> : null}
              </div>
              <div>
                <div className="ss-plan-price">{price.amount}</div>
                {price.per ? <div className="ss-plan-per">{price.per}</div> : null}
              </div>
              <p className="ss-plan-body">{card.body}</p>
              {card.free ? (
                <a className="ss-primary" href="/">{t.freePlanCta}</a>
              ) : (
                <p className="ss-plan-soon">
                  <b>{t.planComingSoon}.</b>
                </p>
              )}
            </article>
          );
        })}
      </div>
      {null}
    </>
  );
}
