import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { CtaRow, renderInline, SectionBlock, UpdatedLine } from "../site/prose";
import type { Route, SiteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";

type PageProps = { route: Route; content: PageContent; config: SiteConfig };

// About: a strictly content-only page — the approved h1, lede and sections in
// their approved order, one call to action back into the converter. No form,
// no pricing, no plan wording: the page only explains what the tool is.

export default function AboutPage({ route, content, config }: PageProps) {
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main" className="ss-page-light">
        <div className="ss-shell ss-doc-head">
          <h1>{content.h1}</h1>
          <UpdatedLine date={content.updatedAt} />
          {content.heroText ? <p className="ss-doc-lede">{renderInline(content.heroText)}</p> : null}
        </div>
        {content.sections.map((section, index) => (
          <SectionBlock key={section.id} section={section} banded={index % 2 === 1} />
        ))}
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
