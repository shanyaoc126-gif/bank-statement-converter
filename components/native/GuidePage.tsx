import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { CtaRow, FaqList, renderInline, SectionBlock, UpdatedLine } from "../site/prose";
import { uiStringsFor } from "@/lib/ui-strings";
import type { Route, SiteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";

type PageProps = { route: Route; content: PageContent; config: SiteConfig };

// PDF-to-Excel guide: a steps + FAQ content page in the same family as the
// other doc pages — the approved h1, lede and sections in their approved
// order, the FAQ band, then one call to action back into the converter.
// No form, no plan wording: the page only teaches the method and points at
// the free tool.

export default function GuidePage({ route, content, config }: PageProps) {
  const t = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main" className="ss-page-light">
        <div className="ss-shell ss-doc-head">
          <h1>{content.h1}</h1>
          <UpdatedLine date={content.updatedAt} />
          {content.sections.length > 1 ? (
            <nav className="ss-toc" aria-label="On this page">
              <p className="ss-toc-title">On this page</p>
              <ol>
                {content.sections.map((section) => (
                  <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>
                ))}
              </ol>
            </nav>
          ) : null}
          {content.toolHint ? <p className="ss-hint">{renderInline(content.toolHint)}</p> : null}
          {content.heroText ? <p className="ss-doc-lede">{renderInline(content.heroText)}</p> : null}
        </div>
        {content.sections.map((section, index) => (
          <SectionBlock key={section.id} section={section} banded={index % 2 === 1} />
        ))}
        {content.faq?.length ? (
          <section id="faq" className="ss-section ss-band">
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
