"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";
import { formatMessage, formatNumber } from "@/lib/ui-strings";
import {
  linesFromItems,
  parseStatementLines,
  recalcTotals,
  rowsToCsv,
  rowsToXlsx,
  type CsvDelimiter,
  type PdfTextItem,
  type StatementRow,
} from "@/lib/statement-engine";

// convert-statement: the whole loop in one card. A text-layer PDF is parsed
// in the visitor's browser (nothing is uploaded); the reconciliation strip
// and the editable table recompute live; XLSX and CSV export from the edited
// rows. Scanned PDFs (no text layer) are refused with the reason and the
// way out, per the tool spec.

type RunState = "empty" | "ready" | "working" | "success" | "error";
type ToolError = { code: string; message: string; link?: { label: string; href: string } };
type EditRow = { id: number; date: string; description: string; amountText: string; balance: number | null; suspicious: boolean };

const MAX_BYTES = 50 * 1024 * 1024;

export default function StatementTool({ strings: t }: { strings: UiStrings }) {
  const [state, setState] = useState<RunState>("empty");
  const [file, setFile] = useState<{ name: string; size: number } | null>(null);
  const [error, setError] = useState<ToolError | null>(null);
  const [progress, setProgress] = useState({ stage: "read" as "read" | "extract" | "check", done: 0, total: 1, rows: 0 });
  const [editRows, setEditRows] = useState<EditRow[]>([]);
  const [pages, setPages] = useState(0);
  const [signAmbiguous, setSignAmbiguous] = useState(0);
  const [includeBalance, setIncludeBalance] = useState(true);
  const [delimiter, setDelimiter] = useState<CsvDelimiter>(",");
  const [dragOver, setDragOver] = useState(false);
  const [isSample, setIsSample] = useState(false);
  const [sampleBusy, setSampleBusy] = useState(false);
  const bytesRef = useRef<ArrayBuffer | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const amountOf = (row: EditRow): number => {
    const parsed = parseFloat(row.amountText.replace(/[^0-9.\-]/g, ""));
    return Number.isFinite(parsed) ? Math.round(parsed * 100) / 100 : 0;
  };

  const recon = useMemo(() => {
    const model = editRows.map((row) => ({
      date: row.date,
      description: row.description,
      amount: amountOf(row),
      balance: row.balance,
    }));
    return { ...recalcTotals(model), pages };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editRows, pages]);

  const liveSuspects = editRows.reduce((n, row) => n + (row.suspicious ? 1 : 0), 0);

  const fmtPlain = (value: number) =>
    formatNumber(Math.abs(value), "en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const formatSize = (bytes: number) =>
    bytes >= 1024 * 1024
      ? `${formatNumber(Math.round((bytes / 1048576) * 10) / 10, "en", { maximumFractionDigits: 1 })} MB`
      : `${formatNumber(Math.round(bytes / 1024), "en")} KB`;

  const fail = useCallback((code: string, message: string, link?: ToolError["link"]) => {
    setError({ code, message, link });
    setState("error");
  }, []);

  const reset = useCallback(() => {
    bytesRef.current = null;
    setFile(null);
    setEditRows([]);
    setPages(0);
    setSignAmbiguous(0);
    setIsSample(false);
    setError(null);
    setProgress({ stage: "read", done: 0, total: 1, rows: 0 });
    setState("empty");
    if (inputRef.current) inputRef.current.value = "";
  }, []);

  const acceptFile = useCallback(async (chosen: File) => {
    setError(null);
    if (chosen.size > MAX_BYTES) {
      fail("too_large", formatMessage(t.errTooLarge, { limit: t.fileSizeLimit }));
      return;
    }
    const head = new Uint8Array(await chosen.slice(0, 5).arrayBuffer());
    const looksPdf = head.length >= 4 && head[0] === 0x25 && head[1] === 0x50 && head[2] === 0x44 && head[3] === 0x46;
    if (!looksPdf) {
      fail("not_pdf", t.errNotPdf);
      return;
    }
    bytesRef.current = await chosen.arrayBuffer();
    setFile({ name: chosen.name, size: chosen.size });
    setEditRows([]);
    setPages(0);
    setSignAmbiguous(0);
    setIsSample(false);
    setState("ready");
  }, [fail, t]);

  const convert = useCallback(async (autoRun = false) => {
    if (state === "working") return;
    if (!bytesRef.current) {
      if (!autoRun) inputRef.current?.focus();
      return;
    }
    setState("working");
    setError(null);
    setProgress({ stage: "read", done: 0, total: 1, rows: 0 });
    const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
      const task = pdfjs.getDocument({
        data: bytesRef.current.slice(0),
        cMapUrl: "/pdfjs/cmaps/",
        cMapPacked: true,
        standardFontDataUrl: "/pdfjs/standard_fonts/",
        wasmUrl: "/pdfjs/wasm/",
      });
      const doc = await task.promise;
      const total = doc.numPages;
      if (total > 100) {
        task.destroy();
        fail("too_many_pages", formatMessage(t.errTooManyPages, { n: total }), { label: t.plansLink, href: "/pricing/" });
        return;
      }
      const pageLines: string[][] = [];
      for (let p = 1; p <= total; p += 1) {
        const page = await doc.getPage(p);
        const content = await page.getTextContent();
        pageLines.push(linesFromItems(content.items as PdfTextItem[]));
        setProgress({ stage: "read", done: p, total, rows: 0 });
      }
      const model = parseStatementLines(pageLines);
      const textAmount = pageLines.reduce((sum, lines) => sum + lines.join(" ").length, 0);
      setProgress({ stage: "extract", done: total, total, rows: model.rows.length });
      await wait(80);
      setProgress({ stage: "check", done: total, total, rows: model.rows.length });
      await wait(60);
      if (model.rows.length === 0) {
        task.destroy();
        if (textAmount < 60) {
          fail("no_text_layer", t.errNoText, { label: t.scannedLink, href: "/pricing/" });
        } else {
          fail("parse_failed", t.errParse, { label: t.parseLink, href: "/contact/" });
        }
        return;
      }
      setPages(model.pages);
      setSignAmbiguous(model.signAmbiguous);
      setEditRows(model.rows.map((row: StatementRow, index) => ({
        id: index + 1,
        date: row.date,
        description: row.description,
        amountText: row.amount.toFixed(2),
        balance: row.balance,
        suspicious: row.suspicious ?? false,
      })));
      setState("success");
      task.destroy();
    } catch (e) {
      const name = e instanceof Error ? e.name : "";
      if (name === "PasswordException") {
        fail("encrypted", t.errEncrypted);
      } else {
        fail("read_failed", t.errGeneric, { label: t.genericLink, href: "/contact/" });
      }
    }
  }, [fail, state, t]);

  const updateCell = useCallback((id: number, field: "date" | "description" | "amount", value: string) => {
    setEditRows((rows) =>
      rows.map((row) => (row.id === id ? { ...row, [field]: value, ...(field === "amount" ? { suspicious: false } : null) } : row))
    );
  }, []);

  const loadSample = useCallback(async () => {
    if (sampleBusy || state === "working") return;
    setSampleBusy(true);
    try {
      const res = await fetch("/samples/sample-checking-statement.pdf");
      if (!res.ok) throw new Error("sample fetch failed");
      const sampleFile = new File([await res.arrayBuffer()], "sample-checking-statement.pdf", { type: "application/pdf" });
      await acceptFile(sampleFile);
      setIsSample(true);
      await convert(true);
    } catch {
      fail("sample_failed", t.errGeneric, { label: t.genericLink, href: "/contact/" });
    } finally {
      setSampleBusy(false);
    }
  }, [acceptFile, convert, fail, sampleBusy, state, t]);

  const download = useCallback(async (format: "xlsx" | "csv") => {
    if (!editRows.length) return;
    const model: StatementRow[] = editRows.map((row) => ({
      date: row.date,
      description: row.description,
      amount: amountOf(row),
      balance: row.balance,
    }));
    const base = (file?.name ?? "statement").replace(/\.pdf$/i, "").replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "statement";
    let blob: Blob;
    let name: string;
    if (format === "csv") {
      blob = new Blob([rowsToCsv(model, includeBalance, delimiter)], { type: "text/csv;charset=utf-8" });
      name = `${base}.csv`;
    } else {
      blob = new Blob([rowsToXlsx(model, includeBalance) as BlobPart], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      name = `${base}.xlsx`;
    }
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, [delimiter, editRows, file, includeBalance]);

  const pct = state === "success"
    ? 100
    : progress.stage === "read"
      ? 5 + Math.round((50 * progress.done) / Math.max(1, progress.total))
      : progress.stage === "extract"
        ? 62
        : 88;
  const checkDone = state === "success";
  const stageLine = progress.stage === "read"
    ? formatMessage(t.stageReadCount, { done: progress.done, total: progress.total })
    : progress.stage === "extract"
      ? formatMessage(t.stageExtractCount, { n: progress.rows })
      : t.stageCheck;

  const seal = !recon.hasBalance ? (
    <span className="ss-seal is-idle">{t.idleSeal}</span>
  ) : recon.chainOk ? (
    <span className="ss-seal">{t.balancedSeal}</span>
  ) : (
    <span className="ss-seal is-off">{formatMessage(t.offSeal, { amount: fmtPlain(recon.chainError ?? 0) })}</span>
  );

  return (
    <section
      className="ss-tool"
      data-capability="convert-statement"
      data-operation="convert-statement"
      data-state={state}
      data-error={state === "error" ? error?.code : undefined}
      aria-label={t.toolLabel}
    >
      <div className={`ss-tool-body${state === "success" ? "" : " is-landing"}`}>
        <div className="ss-tool-part">
          <div
            className={`ss-drop${dragOver ? " is-dragover" : ""}${file ? " has-file" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const chosen = e.dataTransfer.files?.[0];
              if (chosen) void acceptFile(chosen);
            }}
          >
            <input
              id="statement-file"
              ref={inputRef}
              data-tool-input="statement"
              className="ss-file-input"
              type="file"
              accept="application/pdf,.pdf"
              aria-label={t.dropAria}
              onChange={(e) => {
                const chosen = e.target.files?.[0];
                if (chosen) void acceptFile(chosen);
              }}
            />
            {file ? (
              <div className="ss-chosen">
                <svg className="ss-chosen-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <path d="M14 3H7a1.5 1.5 0 0 0-1.5 1.5v15A1.5 1.5 0 0 0 7 21h10a1.5 1.5 0 0 0 1.5-1.5V7.5L14 3Z" strokeLinejoin="round" />
                  <path d="M14 3v4.5h4.5" strokeLinejoin="round" />
                </svg>
                <div className="ss-chosen-text">
                  <div className="ss-chosen-name" title={file.name}>{file.name}</div>
                  <div className="ss-chosen-meta">{formatSize(file.size)}</div>
                </div>
                <div className="ss-chosen-actions">
                  <label className="ss-quiet" htmlFor="statement-file">{t.chooseFile}</label>
                  <button type="button" className="ss-quiet" onClick={reset}>{t.remove}</button>
                </div>
              </div>
            ) : (
              <div
                className="ss-drop-face"
                onClick={(e) => {
                  if (!(e.target as HTMLElement).closest("label")) inputRef.current?.click();
                }}
              >
                <svg className="ss-drop-arrow" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <path d="M12 16V4m0 0L7 9m5-5 5 5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M4 16v3a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-3" strokeLinecap="round" />
                </svg>
                <p className="ss-drop-lead">{t.dropLead}</p>
                <p className="ss-drop-or">{t.dropOr}</p>
                <label className="ss-secondary ss-choose-look" htmlFor="statement-file">{t.chooseFile}</label>
                <p className="ss-file-hint">{t.dropHint}</p>
              </div>
            )}
          </div>

          {!file ? (
            <button type="button" className="ss-quiet ss-sample-btn" disabled={sampleBusy} onClick={() => void loadSample()}>
              {sampleBusy ? t.trySampleBusy : t.trySample}
            </button>
          ) : null}

          {state === "ready" ? <p className="ss-file-hint ss-ready-hint">{isSample ? t.sampleNote : t.chosenReady}</p> : null}

          {state === "working" ? (
            <div className="ss-progress" role="status">
              <p className="ss-stage">{stageLine}</p>
              <div className="ss-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-valuetext={stageLine}>
                <i style={{ width: `${pct}%` }} />
              </div>
              <ul className="ss-steps">
                <li className={progress.stage !== "read" || progress.done >= progress.total ? "done" : ""}>{t.stageRead}</li>
                <li className={progress.stage === "check" ? "done" : ""}>{t.stageExtract}</li>
                <li className={checkDone ? "done" : ""}>{t.stageCheck}</li>
              </ul>
            </div>
          ) : null}

          {state === "error" && error ? (
            <div className="ss-error" role="alert">
              <span>{error.message}</span>
              {error.link ? <a className="ss-error-link" href={error.link.href}>{error.link.label}</a> : null}
            </div>
          ) : null}
        </div>

        {state === "success" ? (
        <div className="ss-tool-part">
          <div className="ss-result" aria-live="polite">
              <p className="ss-vh">{formatMessage(t.resultAnnounce, { tx: editRows.length, pages })}</p>
              <div className="ss-recon">
                <div><span>{t.pagesLabel}</span><b>{formatNumber(pages, "en")}</b></div>
                <div><span>{t.txLabel}</span><b>{formatNumber(editRows.length, "en")}</b></div>
                <div><span>{t.debitsLabel}</span><b>{"-" + fmtPlain(recon.totalDebits)}</b></div>
                <div><span>{t.creditsLabel}</span><b>{"+" + fmtPlain(recon.totalCredits)}</b></div>
                <div><span>{t.netLabel}</span><b>{recon.netChange < 0 ? "-" : "+"}{fmtPlain(recon.netChange)}</b></div>
                {seal}
              </div>
              {liveSuspects > 0 ? (
                <p className="ss-export-hint">{formatMessage(t.signNote, { n: liveSuspects })}</p>
              ) : null}
              {recon.hasBalance && !recon.chainOk && recon.chainBreakIndex != null ? (
                <p className="ss-export-hint ss-break-note">{formatMessage(t.rowBreakNote, { n: recon.chainBreakIndex + 1 })}</p>
              ) : null}
              <div className="ss-tablewrap" tabIndex={0} role="region" aria-label={t.tableCaption}>
                <table className="ss-table">
                  <thead>
                    <tr>
                      <th scope="col">{t.thDate}</th>
                      <th scope="col" className="ss-col-desc">{t.thDescription}</th>
                      <th scope="col" className="num">{t.thAmount}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {editRows.map((row, index) => {
                      const amount = amountOf(row);
                      const isBreak = recon.chainBreakIndex === index;
                      return (
                        <tr key={row.id} className={row.suspicious ? "is-suspect" : isBreak ? "is-break" : undefined}>
                          <td>
                            <input
                              className="ss-cell"
                              value={row.date}
                              aria-label={formatMessage(t.rowDateAria, { n: index + 1 })}
                              onChange={(e) => updateCell(row.id, "date", e.target.value)}
                            />
                          </td>
                          <td>
                            <input
                              className="ss-cell"
                              value={row.description}
                              aria-label={formatMessage(t.rowDescriptionAria, { n: index + 1 })}
                              onChange={(e) => updateCell(row.id, "description", e.target.value)}
                            />
                          </td>
                          <td className={amount < 0 ? "is-debit num" : "is-credit num"}>
                            <input
                              className="ss-cell num"
                              inputMode="decimal"
                              value={row.amountText}
                              aria-label={formatMessage(
                                isBreak ? t.rowBreakAria : row.suspicious ? t.rowSuspectAria : t.rowAmountAria,
                                { n: index + 1 }
                              )}
                              onChange={(e) => updateCell(row.id, "amount", e.target.value)}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="ss-exports">
                <button type="button" className="ss-primary" data-shipsite-export="xlsx" onClick={() => void download("xlsx")}>
                  {t.downloadXlsx}
                </button>
                <button type="button" className="ss-secondary" data-shipsite-export="csv" onClick={() => void download("csv")}>
                  {t.downloadCsv}
                </button>
              </div>
              <p className="ss-export-hint">{t.exportHint}</p>
            </div>
        </div>
        ) : null}
      </div>

      {state !== "success" ? (
        <div className="ss-convert-row">
          <button
            type="button"
            className="ss-primary ss-convert"
            aria-disabled={state === "empty" || state === "error" ? true : undefined}
            disabled={state === "working"}
            aria-busy={state === "working" ? true : undefined}
            onClick={() => void convert()}
          >
            {state === "ready" || state === "working" ? (
              <span>{state === "working" ? t.convertWorking : t.convertReady}</span>
            ) : (
              <span>
                {t.convertEmpty} <span className="ss-convert-miss">— {t.convertEmptySuffix}</span>
              </span>
            )}
          </button>
        </div>
      ) : null}

      <details className="ss-tool-more">
        <summary>{t.moreOptions}</summary>
        <div className="ss-more-row">
          <input id="ss-include-balance" type="checkbox" checked={includeBalance} onChange={(e) => setIncludeBalance(e.target.checked)} />
          <label htmlFor="ss-include-balance">{t.includeBalance}</label>
        </div>
        <div className="ss-more-row">
          <label className="ss-more-label" htmlFor="ss-csv-delimiter">{t.csvDelimiter}</label>
          <select id="ss-csv-delimiter" value={delimiter} onChange={(e) => setDelimiter(e.target.value as CsvDelimiter)}>
            <option value=",">{t.csvDelimiterComma}</option>
            <option value=";">{t.csvDelimiterSemicolon}</option>
            <option value={"\t"}>{t.csvDelimiterTab}</option>
          </select>
        </div>
      </details>
    </section>
  );
}
