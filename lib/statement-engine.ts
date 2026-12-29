// Bank statement parsing engine: pure TypeScript, shared by the browser tool
// (components/native/StatementTool.tsx) and by the offline measurement
// scripts in checks/. No DOM and no fetch here — text lines in, a
// transaction model out. The lines come from the PDF text layer (one array
// of visual lines per page, assembled by the tool from pdf.js items).

import { zipSync } from "fflate";

export type StatementRow = {
  date: string;
  description: string;
  amount: number; // signed: debits negative, credits positive
  balance: number | null; // the statement's own running balance, when printed
  suspicious?: boolean; // the PDF carried no sign for this amount; a debit was assumed
};

export type StatementModel = {
  rows: StatementRow[];
  pages: number;
  hasBalance: boolean;
  chainOk: boolean | null; // do the rows reconcile with the printed balance column?
  chainError: number | null; // expected minus stated closing balance, when off
  chainBreakIndex: number | null; // the row whose printed balance first stops matching
  totalDebits: number; // negative sum
  totalCredits: number; // positive sum
  netChange: number;
  signAmbiguous: number; // unsigned amounts the parser had to assume were debits
};

type RawRow = {
  date: string;
  description: string;
  amount: number;
  balance: number | null;
  unsigned: boolean; // the PDF carried no sign; a debit was assumed
};

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};

// Boilerplate lines that must never become rows. A line that also carries a
// decimal amount is kept (a "Balance brought forward 1,204.10" line still
// has no date, so it cannot become a row anyway).
const NOISE_RE = /(?:page\s*\d+(?:\s*of\s*\d+)?|statement\s+of\s+account|continued\b|previous\s+balance|opening\s+balance|closing\s+balance|ending\s+balance|beginning\s+balance|balance\s+(?:brought|carried)\s+forward|brought\s+forward|carried\s+forward|total\s+(?:deposits?|withdrawals?|credits?|debits?)|subtotal|date\s+of\s+statement|account\s+(?:number|name)|sort\s+code|member\s+fdic|deposit\s+insurance)/i;

// The column-header line ("Date Description Amount Balance").
const HEADER_RE = /\b(?:date|posted|value\s+date|transaction|details?|description|memo|narrative|particulars)\b.*\b(?:amount|debit|credit|withdraw\w*|deposit\w*|balance|money\s+in|money\s+out|paid\s+in|paid\s+out)\b/i;

type DateHit = { text: string; start: number; end: number; month: number; day: number; year: number; full: boolean };

function normYear(year: number): number {
  if (year >= 1000) return year;
  return year >= 70 ? 1900 + year : 2000 + year;
}

function dateHit(text: string, start: number, end: number, month: number, day: number, year: number, full: boolean): DateHit | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  if (year < 1990 || year > 2100) return null;
  return { text, start, end, month, day, year, full };
}

/** Find the date that leads a statement line, if any. */
function findDate(line: string, carried: { month: number; year: number } | null): DateHit | null {
  const head = line.slice(0, 42);

  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/.exec(head);
  if (m) return dateHit(m[0], m.index, m.index + m[0].length, +m[2], +m[3], +m[1], true);

  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/.exec(head);
  if (m) {
    const a = +m[1];
    const b = +m[2];
    // Mixed conventions exist: when the first number cannot be a month, swap.
    const month = a > 12 && b <= 12 ? b : a;
    const day = a > 12 && b <= 12 ? a : b;
    return dateHit(m[0], m.index, m.index + m[0].length, month, day, normYear(+m[3]), true);
  }

  m = /^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s*,?\s*(\d{4}))?/.exec(head);
  if (m) {
    const month = MONTHS[m[1].slice(0, 3).toLowerCase()] ?? (m[1].toLowerCase().startsWith("sept") ? 9 : undefined);
    if (month) return dateHit(m[0], 0, m[0].length, month, +m[2], m[3] ? normYear(+m[3]) : carried?.year ?? 0, Boolean(m[3]));
  }

  m = /^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\.?(?:\s*,?\s*(\d{4}))?/.exec(head);
  if (m) {
    const month = MONTHS[m[2].slice(0, 3).toLowerCase()] ?? (m[2].toLowerCase().startsWith("sept") ? 9 : undefined);
    if (month) return dateHit(m[0], 0, m[0].length, month, +m[1], m[3] ? normYear(+m[3]) : carried?.year ?? 0, Boolean(m[3]));
  }

  // "MM/DD" without a year, understood with the month seen before it.
  m = /^(\d{1,2})[-/.](\d{1,2})(?![\d/.])/.exec(head);
  if (m && carried) {
    const a = +m[1];
    const b = +m[2];
    const month = a > 12 && b <= 12 ? b : a;
    const day = a > 12 && b <= 12 ? a : b;
    if (month === carried.month) return dateHit(m[0], m.index, m.index + m[0].length, month, day, carried.year, false);
  }
  return null;
}

type AmountHit = { value: number; start: number; end: number; explicit: boolean };

const AMOUNT_RE = /(?<![\w.,/])(\(?\s*-?\s*[$£€]?\s?-?\d[\d,]*(?:\.\d{1,2})?\s*\)?\s?-?(?:\s*(?:DR|CR))?(?![\w.,%/]))/gi;

/** Find money amounts in the text that remains after the date was lifted out. */
function findAmounts(text: string): AmountHit[] {
  const hits: AmountHit[] = [];
  AMOUNT_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = AMOUNT_RE.exec(text)) !== null) {
    const raw = m[0];
    if (!/\d/.test(raw)) continue;
    const paren = /\(/.test(raw) && /\)/.test(raw);
    const cleaned = raw.replace(/[()$£€\s]/g, "");
    const dr = /DR$/i.test(cleaned);
    const cr = /CR$/i.test(cleaned);
    const trailingMinus = /-$/.test(cleaned);
    const numStr = cleaned.replace(/[-]$/, "").replace(/(?:DR|CR)$/i, "");
    if (!/\d/.test(numStr)) continue;
    if (numStr.length < 2 && !/\./.test(numStr)) continue; // lone digits are page and footnote numbers
    const value = parseFloat(numStr.replace(/,/g, ""));
    if (!Number.isFinite(value) || value === 0) continue;
    const explicit = /^-/.test(raw) || paren || dr || cr || trailingMinus;
    const signed = dr || paren || trailingMinus || /^-/.test(cleaned) ? -Math.abs(value)
      : cr ? Math.abs(value)
      : value;
    hits.push({ value: signed, start: m.index, end: m.index + raw.length, explicit });
  }
  return hits;
}

function trimDescription(text: string): string {
  return text.replace(/^[\s|:·.\-–—]+/, "").replace(/[\s|:·,\-–—]+$/, "").replace(/\s{2,}/g, " ").trim();
}

function assembleRow(dateText: string, rest: string, amounts: AmountHit[], prevBalance: number | null): RawRow {
  let amount: number;
  let balance: number | null = null;
  let unsigned = !amounts[0].explicit;

  if (amounts.length === 1) {
    amount = amounts[0].explicit ? amounts[0].value : -Math.abs(amounts[0].value);
  } else {
    const last = amounts[amounts.length - 1];
    let chosen = -1;
    let chosenSign = 1;
    if (prevBalance != null) {
      for (let i = 0; i < amounts.length - 1; i++) {
        for (const sign of [1, -1]) {
          if (Math.abs(prevBalance + sign * Math.abs(amounts[i].value) - last.value) < 0.011) {
            chosen = i;
            chosenSign = sign;
            break;
          }
        }
        if (chosen >= 0) break;
      }
    }
    if (chosen >= 0) {
      amount = chosenSign * Math.abs(amounts[chosen].value);
      balance = last.value;
      unsigned = false;
    } else {
      amount = amounts[0].explicit ? amounts[0].value : -Math.abs(amounts[0].value);
      balance = last.value;
    }
  }

  const first = amounts[0];
  // `rest` is the line with the date lifted out; amounts carry positions in it.
  const description = trimDescription(rest.slice(0, first.start).replace(/\s{2,}/g, " "));
  return { date: dateText, description, amount, balance, unsigned };
}

/** Parse whole pages of visual lines into a transaction model. */
export function parseStatementLines(pages: string[][]): StatementModel {
  const rows: RawRow[] = [];
  let carried: { month: number; year: number } | null = null;

  for (const lines of pages) {
    let pageRowIndex = -1; // the last row created on this page (for wrapped descriptions)
    for (const rawLine of lines) {
      const line = rawLine.replace(/\s+/g, " ").trim();
      if (!line) continue;
      if (NOISE_RE.test(line) && !/\d[\d,]*\.\d{2}\b/.test(line)) continue;

      const date = findDate(line, carried);
      const rest = date ? line.slice(0, date.start) + " " + line.slice(date.end) : line;
      const amounts = findAmounts(rest);

      if (!date) {
        if (HEADER_RE.test(line)) continue;
        // Wrapped description text under the previous row. Reference digits
        // (order ids, check numbers) ride along; printed money does not.
        if (
          pageRowIndex >= 0 &&
          line.length <= 64 &&
          rows[pageRowIndex].description.length <= 80 &&
          !/\d[,\d]*\.\d{2}\b/.test(line) &&
          /[A-Za-z]{2}/.test(line)
        ) {
          rows[pageRowIndex].description = trimDescription(rows[pageRowIndex].description + " " + line);
        }
        continue;
      }
      if (!date || amounts.length === 0) continue;

      if (date.full) carried = { month: date.month, year: date.year };

      const prevBalance = rows.length ? rows[rows.length - 1].balance : null;
      rows.push(assembleRow(date.text, rest, amounts, prevBalance));
      pageRowIndex = rows.length - 1;
    }
  }

  const signAmbiguous = rows.filter((row) => row.unsigned).length;
  const plain: StatementRow[] = rows.map(({ date, description, amount, balance, unsigned }) => ({
    date,
    description,
    amount,
    balance,
    suspicious: unsigned,
  }));
  return finalize(plain, pages.length, signAmbiguous);
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Totals and the balance-chain verdict, recomputed from the rows as they are now. */
export function recalcTotals(rows: StatementRow[]): Pick<StatementModel, "hasBalance" | "chainOk" | "chainError" | "chainBreakIndex" | "totalDebits" | "totalCredits" | "netChange"> {
  let totalDebits = 0;
  let totalCredits = 0;
  for (const row of rows) {
    if (row.amount < 0) totalDebits += row.amount;
    else totalCredits += row.amount;
  }
  const balanceIndexes = rows.map((row, index) => (row.balance != null ? index : -1)).filter((index) => index >= 0);
  let chainOk: boolean | null = null;
  let chainError: number | null = null;
  let chainBreakIndex: number | null = null;
  if (balanceIndexes.length >= 2) {
    // Statements print the balance AFTER each row, so the first stated balance
    // already includes its row's amount. Seed there and check every later row.
    let expected = rows[balanceIndexes[0]].balance!;
    chainOk = true;
    for (let i = balanceIndexes[0] + 1; i < rows.length; i++) {
      expected += rows[i].amount;
      const stated = rows[i].balance;
      if (stated != null) {
        if (Math.abs(expected - stated) > 0.011) {
          chainOk = false;
          chainError = expected - stated;
          if (chainBreakIndex == null) chainBreakIndex = i; // point at the first row that breaks
        }
        expected = stated; // trust the statement's own figure and carry on
      }
    }
    chainError = chainOk ? null : round2(chainError ?? 0);
  }
  return {
    hasBalance: balanceIndexes.length >= 1,
    chainOk,
    chainError,
    chainBreakIndex,
    totalDebits: round2(totalDebits),
    totalCredits: round2(totalCredits),
    netChange: round2(totalDebits + totalCredits),
  };
}

function finalize(rows: StatementRow[], pages: number, signAmbiguous: number): StatementModel {
  return { rows, pages, signAmbiguous, ...recalcTotals(rows) };
}

function xmlEscape(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function csvCell(value: string, delimiter: string): string {
  return new RegExp(`["\\r\\n${escapeRegExp(delimiter)}]`).test(value)
    ? '"' + value.replace(/"/g, '""') + '"'
    : value;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\-]/g, "\\$&");
}

export type CsvDelimiter = "," | ";" | "\t";

/** CSV of the transaction list, Excel-ready. The delimiter is a comma by
 * default; semicolon and tab match locales and importers that split on them. */
export function rowsToCsv(rows: StatementRow[], includeBalance: boolean, delimiter: CsvDelimiter = ","): string {
  const head = ["Date", "Description", "Amount", ...(includeBalance ? ["Balance"] : [])]
    .map((cell) => csvCell(cell, delimiter))
    .join(delimiter);
  const lines = [head];
  for (const row of rows) {
    const cells = [row.date, row.description, row.amount.toFixed(2)];
    if (includeBalance) cells.push(row.balance == null ? "" : row.balance.toFixed(2));
    lines.push(cells.map((cell) => csvCell(cell, delimiter)).join(delimiter));
  }
  return lines.join("\r\n") + "\r\n";
}

function xlsxColumn(index: number): string {
  let n = index + 1;
  let name = "";
  while (n > 0) {
    const rest = (n - 1) % 26;
    name = String.fromCharCode(65 + rest) + name;
    n = Math.floor((n - 1) / 26);
  }
  return name;
}

const XML_HEAD = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>`;

/** A minimal, valid .xlsx workbook of the transaction list, zipped with fflate. */
export function rowsToXlsx(rows: StatementRow[], includeBalance: boolean, sheetName = "Statement"): Uint8Array {
  const header = includeBalance ? ["Date", "Description", "Amount", "Balance"] : ["Date", "Description", "Amount"];
  const cellText = (ref: string, value: string) => `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(value)}</t></is></c>`;
  const cellNumber = (ref: string, value: number) => `<c r="${ref}"><v>${String(value)}</v></c>`;

  const rowsXml: string[] = [`<row r="1">${header.map((h, i) => cellText(xlsxColumn(i) + "1", h)).join("")}</row>`];
  rows.forEach((row, index) => {
    const n = index + 2;
    const cells = [cellText(`A${n}`, row.date), cellText(`B${n}`, row.description), cellNumber(`C${n}`, round2(row.amount))];
    if (includeBalance && row.balance != null) cells.push(cellNumber(`D${n}`, round2(row.balance)));
    rowsXml.push(`<row r="${n}">${cells.join("")}</row>`);
  });

  const types = `${XML_HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`;
  const rels = `${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  const workbook = `${XML_HEAD}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${xmlEscape(sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`;
  const workbookRels = `${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`;
  const styles = `${XML_HEAD}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="1"><fill><patternFill patternType="none"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="1"><xf xfId="0"/></cellXfs></styleSheet>`;
  const sheet = `${XML_HEAD}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rowsXml.join("")}</sheetData></worksheet>`;

  const encoder = new TextEncoder();
  const files: Record<string, Uint8Array> = {
    "[Content_Types].xml": encoder.encode(types),
    "_rels/.rels": encoder.encode(rels),
    "xl/workbook.xml": encoder.encode(workbook),
    "xl/_rels/workbook.xml.rels": encoder.encode(workbookRels),
    "xl/styles.xml": encoder.encode(styles),
    "xl/worksheets/sheet1.xml": encoder.encode(sheet),
  };
  return zipSync(files, { level: 6 });
}

/** A text item as pdf.js reports it in getTextContent(). */
export type PdfTextItem = { str?: string; transform?: number[]; width?: number };

/** Assemble the visual text lines of one page from pdf.js text items. */
export function linesFromItems(items: PdfTextItem[]): string[] {
  const lines = new Map<number, { x: number; w: number; str: string }[]>();
  for (const item of items) {
    if (!item || typeof item.str !== "string" || !item.str) continue;
    const y = Math.round((item.transform?.[5] ?? 0) / 2) * 2;
    const list = lines.get(y) ?? [];
    list.push({ x: item.transform?.[4] ?? 0, w: item.width ?? 0, str: item.str });
    lines.set(y, list);
  }
  const ys = [...lines.keys()].sort((a, b) => b - a);
  const out: string[] = [];
  for (const y of ys) {
    const parts = (lines.get(y) ?? []).sort((a, b) => a.x - b.x);
    let line = "";
    let previousEnd = Number.NEGATIVE_INFINITY;
    for (const part of parts) {
      if (line && part.x - previousEnd > 1.2) line += " ";
      line += part.str;
      previousEnd = part.x + part.w;
    }
    const trimmed = line.trim();
    if (trimmed) out.push(trimmed);
  }
  return out;
}
