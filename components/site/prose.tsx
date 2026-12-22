import type { ReactNode } from "react";
import type { PageCta, PageSection } from "@/lib/content";

// Shared prose pieces for the frozen copy: body text with [label](href)
// links, item/step grids, document tables and FAQ accordions. Pages compose
// these into their own skeletons; nothing here imposes a page layout.

const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];

export function renderInline(text: string): ReactNode {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, index) => {
    const match = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (!match) return part;
    const [, label, href] = match;
    const external = /^https?:\/\//i.test(href);
    return (
      <a
        key={index}
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {label}
      </a>
    );
  });
}

export function renderProse(body: string): ReactNode {
  return body.split(/\n{2,}/).map((paragraph, index) => (
    <p key={index}>{renderInline(paragraph)}</p>
  ));
}

export function formatDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!match) return iso;
  const [, y, m, d] = match;
  return `${Number(d)} ${MONTHS[Number(m) - 1] ?? ""} ${y}`;
}

/** "Updated 19 December 2026" in the article header, from the content's own updatedAt. */
export function UpdatedLine({ date }: { date?: string }) {
  if (!date) return null;
  return (
    <p className="ss-doc-meta ss-updated">
      {"Updated "}
      <time dateTime={date}>{formatDate(date)}</time>
    </p>
  );
}

export function SectionTable({ table }: { table: NonNullable<PageSection["table"]> }) {
  return (
    <div className="ss-table-block">
      {table.caption ? <p className="ss-doc-caption">{table.caption}</p> : null}
      <div className="ss-scroll">
        <table className="ss-doc">
          <thead>
            <tr>{table.columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr>
          </thead>
          <tbody>
            {table.rows.map((row, index) => (
              <tr key={index}>
                {row.cells.map((cell, cellIndex) => (
                  <td key={cellIndex}>{renderInline(cell)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.lastCheckedAt ? (
        <p className="ss-checked">
          {"Checked "}
          <time dateTime={table.lastCheckedAt}>{formatDate(table.lastCheckedAt)}</time>
          {"."}
        </p>
      ) : null}
    </div>
  );
}

export function SectionBlock({
  section,
  banded,
  closing,
  actions,
}: {
  section: PageSection;
  banded?: boolean;
  closing?: boolean;
  actions?: ReactNode;
}) {
  const hasGrid = Boolean(section.items?.length || section.steps?.length);
  return (
    <section id={section.id} className={`ss-section${banded ? " ss-band" : ""}${closing ? " ss-closing" : ""}`}>
      <div className="ss-shell">
        {closing ? (
          <div className="ss-closing-card">
            <Inner section={section} hasGrid={hasGrid} />
            {actions}
          </div>
        ) : (
          <Inner section={section} hasGrid={hasGrid} />
        )}
      </div>
    </section>
  );
}

function Inner({ section, hasGrid }: { section: PageSection; hasGrid: boolean }) {
  return (
    <>
      <h2>{section.title}</h2>
      {section.body ? (
        hasGrid ? (
          <div className="ss-lede">{renderProse(section.body)}</div>
        ) : (
          <div className="ss-prose">{renderProse(section.body)}</div>
        )
      ) : null}
      {section.steps?.length ? (
        <ol className="ss-steps-flow">
          {section.steps.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{renderInline(step.body)}</p>
            </li>
          ))}
        </ol>
      ) : null}
      {section.items?.length ? (
        <div className="ss-cols">
          {section.items.map((item) => (
            <div key={item.title}>
              <h3>{item.title}</h3>
              <p>{renderInline(item.body)}</p>
            </div>
          ))}
        </div>
      ) : null}
      {section.table ? <SectionTable table={section.table} /> : null}
    </>
  );
}

export function FaqList({ items }: { items: { question: string; answer: string }[] }) {
  return (
    <div className="ss-faq-list">
      {items.map((item) => (
        <details key={item.question}>
          <summary>{item.question}</summary>
          <div className="ss-faq-a">{renderProse(item.answer)}</div>
        </details>
      ))}
    </div>
  );
}

export function CtaRow({ ctas }: { ctas: PageCta[] }) {
  if (!ctas?.length) return null;
  return (
    <div className="ss-cta-row">
      {ctas.map((cta) => (
        <a
          key={cta.href + cta.label}
          className={cta.primary ? "ss-cta" : "ss-cta ss-cta-ghost"}
          href={cta.href}
        >
          {cta.label}
        </a>
      ))}
    </div>
  );
}
