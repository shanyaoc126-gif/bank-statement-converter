import type { NativeRouteProps } from "./registry";
import type { PageSection } from "@/lib/content";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { FaqList, SectionBlock, SectionTable, CtaRow, renderInline, renderProse } from "../site/prose";
import StatementTool from "./StatementTool";
import ToolDemo from "./ToolDemo";
import { uiStringsFor } from "@/lib/ui-strings";

// Home: the converter is the first screen (comp markup ported), the frozen
// headline sits above it in a quiet role. Per the owner's request the tool
// sits on the left of a two-column hero with a looping "what you get" demo on
// the right; the frozen intro line sits under the split. The middle sections
// (how-it-works, who-for, privacy, compare-free) render as a tidy card grid:
// centred heading, equal-height white cards on the band, existing copy
// verbatim. The remaining sections keep the shared SectionBlock rendering.

const CARD_SECTIONS = new Set(["how-it-works", "who-for", "privacy", "compare-free"]);

export default function HomePage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const last = content.sections.length - 1;
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <div className="ss-shell ss-hero-head">
          <h1 className="ss-hero-kicker">{content.h1}</h1>
          <p className="ss-hero-display">{t.heroDisplay}</p>
        </div>
        <div className="ss-shell" id="convert">
          <div className="ss-hero-split">
            <div className="ss-hero-tool">
              <StatementTool strings={t} />
            </div>
            <div className="ss-hero-demo">
              <ToolDemo />
            </div>
          </div>
        </div>
        <div className="ss-shell ss-hero-intro">
          <p>{renderInline(content.heroText)}</p>
        </div>
        {content.sections.map((section, index) =>
          CARD_SECTIONS.has(section.id) ? (
            <HomeCardSection key={section.id} section={section} />
          ) : (
            <SectionBlock
              key={section.id}
              section={section}
              banded={index % 2 === 1 && index !== last}
              closing={index === last}
              actions={<CtaRow ctas={content.ctas} />}
            />
          ),
        )}
        {content.faq?.length ? (
          <section id="faq" className="ss-section ss-band">
            <div className="ss-shell">
              <h2>{t.faqHeading}</h2>
              <FaqList items={content.faq} />
              <a className="ss-back-tool" href="#convert">{t.backToTool}</a>
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

function HomeCardSection({ section }: { section: PageSection }) {
  const hasGrid = Boolean(section.items?.length || section.steps?.length);
  return (
    <section id={section.id} className="ss-section ss-band">
      <div className="ss-shell">
        <div className="ss-home-head">
          <h2>{section.title}</h2>
          {section.body && hasGrid ? (
            <div className="ss-lede">{renderProse(section.body)}</div>
          ) : null}
        </div>
        {section.steps?.length ? (
          <ol className="ss-home-cards">
            {section.steps.map((step) => (
              <li key={step.title} className="ss-home-card">
                <h3>{step.title}</h3>
                <p>{renderInline(step.body)}</p>
              </li>
            ))}
          </ol>
        ) : null}
        {section.items?.length ? (
          <div className="ss-home-cards">
            {section.items.map((item) => (
              <div key={item.title} className="ss-home-card">
                <h3>{item.title}</h3>
                <p>{renderInline(item.body)}</p>
              </div>
            ))}
          </div>
        ) : null}
        {section.body && !hasGrid ? (
          <div className="ss-home-card ss-home-card-prose">{renderProse(section.body)}</div>
        ) : null}
        {section.table ? <SectionTable table={section.table} /> : null}
      </div>
    </section>
  );
}
