import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { ContactForm } from "../site/ContactForm";
import { CtaRow, renderInline, renderProse, SectionBlock, UpdatedLine } from "../site/prose";
import { uiStringsFor } from "@/lib/ui-strings";
import type { Route, SiteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";

type PageProps = { route: Route; content: PageContent; config: SiteConfig };

// Contact: the form sits where the eye lands — inside the first section,
// directly under its copy — and the rest of the approved sections follow in
// their approved order. The form posts to the site's own Worker and reports
// in its status line whether the message was stored.

export default function ContactPage({ route, content, config }: PageProps) {
  const t = uiStringsFor(config.language);
  const [intro, ...rest] = content.sections;
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main" className="ss-page-light">
        <div className="ss-shell ss-doc-head">
          <h1>{content.h1}</h1>
          <UpdatedLine date={content.updatedAt} />
          {content.heroText ? <p className="ss-doc-lede">{renderInline(content.heroText)}</p> : null}
        </div>
        {intro ? (
          <section id={intro.id} className="ss-section ss-band">
            <div className="ss-shell">
              <h2>{intro.title}</h2>
              {intro.body ? <div className="ss-lede">{renderProse(intro.body)}</div> : null}
              <ContactForm strings={t} />
            </div>
          </section>
        ) : null}
        {rest.map((section, index) => (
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
