import { CtaRow, FaqList, SectionBlock, UpdatedLine } from "./prose";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent } from "@/lib/content";

// A legal document page's body: the approved sections in their approved
// order, an FAQ when the copy has one, and the copy's own closing links.
// Nothing here invents copy — the document renders content/*.json verbatim.

export function LegalDoc({ content, language }: { content: PageContent; language: string }) {
  const t = uiStringsFor(language);
  return (
    <>
      <div className="ss-shell ss-doc-head">
        <h1>{content.h1}</h1>
        <UpdatedLine date={content.updatedAt} />
        {content.heroText ? <p className="ss-doc-lede">{content.heroText}</p> : null}
      </div>
      {content.sections.map((section, index) => (
        <SectionBlock key={section.id} section={section} banded={index % 2 === 1} />
      ))}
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
    </>
  );
}
