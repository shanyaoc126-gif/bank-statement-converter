import type { NativeRouteProps } from "./registry";
import type { PageSection } from "@/lib/content";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { FaqList, SectionBlock, SectionTable, CtaRow, UpdatedLine, renderInline, renderProse } from "../site/prose";
import StatementTool from "./StatementTool";
import ToolDemo from "./ToolDemo";
import { uiStringsFor } from "@/lib/ui-strings";

// Home: the converter is the first screen (comp markup ported), the frozen
// headline sits above it in a quiet role. Per the owner's request the tool
// sits on the left of a two-column hero with a looping "what you get" demo on
// the right; the frozen intro line sits under the split. The middle sections
// (how-it-works, who-for, privacy) render as alternating two-column rows per
// the owner's reference: heading + lead on one side, a bordered supporting
// panel (numbered steps or checklist rows) on the other, white background,
// left-aligned headings, existing copy verbatim. The remaining sections keep
// the shared SectionBlock rendering.

const CARD_SECTIONS = new Set(["how-it-works", "who-for", "privacy"]);
const SPLIT_SECTIONS = ["how-it-works", "who-for", "privacy"];

export default function HomePage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const last = content.sections.length - 1;
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <section className="ss-hero">
          <div className="ss-shell ss-hero-head">
            <p className="ss-hero-kicker">{t.heroDisplay}</p>
            <h1 className="ss-hero-display">{content.h1}</h1>
            {content.updatedAt ? <UpdatedLine date={content.updatedAt} /> : null}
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
        </section>
        {content.sections.map((section, index) =>
          SPLIT_SECTIONS.includes(section.id) ? (
            <HomeSplitSection
              key={section.id}
              section={section}
              flip={SPLIT_SECTIONS.indexOf(section.id) % 2 === 1}
            />
          ) : CARD_SECTIONS.has(section.id) ? (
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

function HomeSplitSection({ section, flip }: { section: PageSection; flip: boolean }) {
  const hasGrid = Boolean(section.items?.length || section.steps?.length);
  return (
    <section id={section.id} className="ss-section ss-split">
      <div className="ss-shell">
        <div className={flip ? "ss-split-row ss-split-flip" : "ss-split-row"}>
          <div className="ss-split-text">
            <h2>{section.title}</h2>
            {section.body && hasGrid ? <div className="ss-split-lead">{renderProse(section.body)}</div> : null}
            {section.link ? (
              <a className="ss-back-tool" href={section.link.href}>{section.link.label}</a>
            ) : null}
          </div>
          <div className="ss-split-panel">
            {section.steps?.length ? (
              <ol className="ss-split-list ss-split-steps">
                {section.steps.map((step) => (
                  <li key={step.title}>
                    <h3>{step.title}</h3>
                    <p>{renderInline(step.body)}</p>
                  </li>
                ))}
              </ol>
            ) : null}
            {section.items?.length ? (
              <ul className="ss-split-list ss-split-check">
                {section.items.map((item) => (
                  <li key={item.title}>
                    <h3>{item.title}</h3>
                    <p>{renderInline(item.body)}</p>
                  </li>
                ))}
              </ul>
            ) : null}
            {section.body && !hasGrid ? <div className="ss-home-card-prose">{renderProse(section.body)}</div> : null}
          </div>
        </div>
        {section.table ? <SectionTable table={section.table} /> : null}
      </div>
    </section>
  );
}
