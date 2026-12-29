import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { PricingPlans, type PlanCard } from "../site/PricingPlans";
import { CtaRow, FaqList, renderInline, renderProse, SectionBlock, UpdatedLine } from "../site/prose";
import { uiStringsFor } from "@/lib/ui-strings";
import type { Route, SiteConfig } from "@/lib/site-config";
import type { PageContent, PageSection } from "@/lib/content";

type PageProps = { route: Route; content: PageContent; config: SiteConfig };

// Pricing: a conventional pricing page — plan cards with a monthly/yearly
// toggle, the approved comparison table, FAQ. Paid cards show a "coming soon"
// line to the public (free-first launch); on the isolated preview an
// allowlisted tester's hydration turns them into test-checkout controls.

function toCards(section: PageSection): PlanCard[] {
  const items = section.items ?? [];
  // Card order in the approved copy: free, Pro, Pro yearly, Studio, Studio
  // yearly, 150-page pack — the buyable tier ids of backend/pay-waffo.mjs.
  const tiers = [undefined, "pro", "pro-annual", "studio", "studio-annual", "pack-150"];
  return items.map((item, index) => {
    const [name, priceLine] = item.title.split(" – ");
    return {
      id: `plan-${index + 1}`,
      name,
      priceLine: priceLine ?? item.title,
      body: item.body,
      free: index === 0,
      yearly: index === 2 || index === 4,
      pack: index === 5,
      recommended: index === 1 || index === 2,
      tier: tiers[index],
    };
  });
}

export default function PricingPage({ route, content, config }: PageProps) {
  const t = uiStringsFor(config.language);
  const [plans, comparison] = content.sections;
  const cards = plans ? toCards(plans) : [];
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main" className="ss-page-light">
        <div className="ss-shell ss-doc-head">
          <h1>{content.h1}</h1>
          <UpdatedLine date={content.updatedAt} />
          {content.heroText ? <p className="ss-doc-lede">{renderInline(content.heroText)}</p> : null}
        </div>
        {plans ? (
          <section id={plans.id} className="ss-section">
            <div className="ss-shell">
              <h2>{plans.title}</h2>
              {plans.body ? <div className="ss-lede">{renderProse(plans.body)}</div> : null}
              <PricingPlans plans={cards} strings={t} />
            </div>
          </section>
        ) : null}
        {comparison ? <SectionBlock section={comparison} banded /> : null}
        {content.faq?.length ? (
          <section id="faq" className="ss-section">
            <div className="ss-shell">
              <h2>{t.faqHeading}</h2>
              <FaqList items={content.faq} />
            </div>
          </section>
        ) : null}
        {content.ctas?.length ? (
          <div className="ss-shell ss-back-tool">
            <CtaRow ctas={content.ctas} />
          </div>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
