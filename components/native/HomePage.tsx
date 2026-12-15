import type { NativeRouteProps } from "./registry";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { FaqList, SectionBlock, CtaRow, renderInline } from "../site/prose";
import StatementTool from "./StatementTool";
import { uiStringsFor } from "@/lib/ui-strings";

// Home: the converter is the first screen (comp markup ported), the frozen
// headline sits above it in a quiet role, the frozen intro line sits under
// the card, then the approved sections in content order, the closing section
// on a white card with the frozen CTAs, and the FAQ last.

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
          <StatementTool strings={t} />
        </div>
        <div className="ss-shell ss-hero-intro">
          <p>{renderInline(content.heroText)}</p>
        </div>
        {content.sections.map((section, index) => (
          <SectionBlock
            key={section.id}
            section={section}
            banded={index % 2 === 1 && index !== last}
            closing={index === last}
            actions={<CtaRow ctas={content.ctas} />}
          />
        ))}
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
