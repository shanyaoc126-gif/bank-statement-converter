// Offline measurement of the statement engine (checks/measure-engine.mjs).
// The right answers are stated here first — the rows each fixture must
// produce — then the engine runs and has to produce exactly them: row
// values, totals, the balance-chain verdict and the break row, plus the
// export files' structure. Totals are recomputed independently from the
// ground-truth rows before the engine is asked for its own.
// Run: node checks/measure-engine.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { unzipSync } from "fflate";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
let failed = false;

function record(name, ok, value, unit, detail) {
  if (!ok) failed = true;
  console.log(`MEASURE ${JSON.stringify({ name, ok, value, unit, detail })}`);
}

const near = (a, b) => Math.abs(a - b) < 0.005;
const descEq = (a, b) => a.replace(/\s+/g, " ").trim().toLowerCase() === b.replace(/\s+/g, " ").trim().toLowerCase();

// ---- ground truth --------------------------------------------------------
// The bundled sample statement (public/samples/sample-checking-statement.pdf),
// whose generator is scripts/make-sample-pdf.mjs: 11 rows, 4 CR credits, 6
// plain debits and one balance-less row the engine must flag as suspicious.
const SAMPLE_ROWS = [
  { date: "01/02/2026", desc: "Deposit - payroll ACME Corp", amount: 2418.5, balance: 2418.5, suspect: false },
  { date: "01/03/2026", desc: "Card purchase Riverside Cafe", amount: -34.2, balance: 2384.3, suspect: false },
  { date: "01/05/2026", desc: "Direct deposit - invoice payment", amount: 1200.0, balance: 3584.3, suspect: false },
  { date: "01/07/2026", desc: "Card purchase Hardware Supply Co", amount: -89.99, balance: 3494.31, suspect: false },
  { date: "01/09/2026", desc: "Monthly service fee", amount: -5.0, balance: 3489.31, suspect: false },
  { date: "01/12/2026", desc: "ATM withdrawal Main Street", amount: -60.0, balance: 3429.31, suspect: false },
  { date: "01/14/2026", desc: "Refund Online Retailer", amount: 23.49, balance: 3452.8, suspect: false },
  { date: "01/16/2026", desc: "Card purchase Office Supply Depot", amount: -112.64, balance: 3340.16, suspect: false },
  { date: "01/18/2026", desc: "Wire transfer - received", amount: 850.0, balance: 4190.16, suspect: false },
  { date: "01/21/2026", desc: "Check payment Water Utility", amount: -76.4, balance: 4113.76, suspect: false },
  { date: "01/23/2026", desc: "Card purchase Gas Station", amount: -45.0, balance: null, suspect: true },
];

// CR / DR suffixes, parenthesised debits, comma thousands, a balanced chain.
const CASE_A_ROWS = [
  { date: "02/01/2026", desc: "OPENING DEPOSIT", amount: 500.0, balance: 500.0, suspect: false },
  { date: "02/03/2026", desc: "GROCERY MART", amount: -62.15, balance: 437.85, suspect: false },
  { date: "02/04/2026", desc: "SALARY FEB", amount: 2350.0, balance: 2787.85, suspect: false },
  { date: "02/10/2026", desc: "ELECTRIC CO", amount: -89.4, balance: 2698.45, suspect: false },
  { date: "02/14/2026", desc: "CASH ATM", amount: -100.0, balance: 2598.45, suspect: false },
  { date: "02/20/2026", desc: "REFUND STORE", amount: 12.3, balance: 2610.75, suspect: false },
  { date: "02/28/2026", desc: "SERVICE FEE", amount: -15.0, balance: 2595.75, suspect: false },
];
const CASE_A_LINES = [
  "ACME BANK - CHECKING",
  "Date Description Amount Balance",
  "02/01/2026 OPENING DEPOSIT 500.00 CR 500.00",
  "02/03/2026 GROCERY MART 62.15 437.85",
  "02/04/2026 SALARY FEB 2,350.00 CR 2,787.85",
  "02/10/2026 ELECTRIC CO (89.40) 2,698.45",
  "02/14/2026 CASH ATM 100.00 2,598.45",
  "02/20/2026 REFUND STORE 12.30 CR 2,610.75",
  "02/28/2026 SERVICE FEE 15.00 2,595.75",
];

// Day-first month-name dates; the opening row's plain amount is unsigned and
// must be read as a debit and flagged, the later rows disambiguated by chain.
const CASE_B_ROWS = [
  { date: "05/01/2026", desc: "Tesco Metro", amount: -12.4, balance: 1187.6, suspect: true },
  { date: "07/01/2026", desc: "Salary", amount: 1500.0, balance: 2687.6, suspect: false },
  { date: "09/01/2026", desc: "Rent", amount: -850.0, balance: 1837.6, suspect: false },
];
const CASE_B_LINES = [
  "NORTH STREET BANK",
  "Date Details Amount Balance",
  "05 Jan 2026 Tesco Metro 12.40 1,187.60",
  "07 Jan 2026 Salary 1,500.00 CR 2,687.60",
  "09 Jan 2026 Rent 850.00 1,837.60",
];

// A printed balance that stops matching: the engine must say chainOk=false,
// point at the first row that breaks (the corrupted one) and size the gap.
const CASE_C_ROWS = structuredClone(CASE_A_ROWS).map((row, index) =>
  index === 2 ? { ...row, balance: 2790.0 } : row,
);
const CASE_C_LINES = CASE_A_LINES.map((line) =>
  line === "02/04/2026 SALARY FEB 2,350.00 CR 2,787.85" ? "02/04/2026 SALARY FEB 2,350.00 CR 2,790.00" : line,
);

// No balance column at all: hasBalance=false, chain verdict null, signs from
// explicit CR and minus marks only. Mirrors the tool-spec acceptance fixture.
const CASE_D_ROWS = [
  { date: "01/02/2026", desc: "COFFEE SHOP", amount: -4.5, balance: null, suspect: false },
  { date: "01/03/2026", desc: "BOOKS", amount: -22.0, balance: null, suspect: false },
  { date: "01/04/2026", desc: "REFUND", amount: 8.0, balance: null, suspect: false },
];
const CASE_D_LINES = [
  "PARISH BANK STATEMENT",
  "Date Description Amount",
  "01/02/2026 COFFEE SHOP -4.50",
  "01/03/2026 BOOKS -22.00",
  "01/04/2026 REFUND 8.00 CR",
];

// Wrapped description: the continuation line carries an order reference with
// long digits, no money, and must merge into the row above it. An opening
// credit first keeps every row's sign decidable from the balance chain.
const CASE_E_ROWS = [
  { date: "04/01/2026", desc: "OPENING BALANCE", amount: 1000.0, balance: 1000.0, suspect: false },
  { date: "04/02/2026", desc: "AMAZON MKTPLACE order 114-2233445-6667788", amount: -43.12, balance: 956.88, suspect: false },
  { date: "04/03/2026", desc: "TRANSFER OUT", amount: -200.0, balance: 756.88, suspect: false },
];
const CASE_E_LINES = [
  "Date Description Amount Balance",
  "04/01/2026 OPENING BALANCE 1,000.00 CR 1,000.00",
  "04/02/2026 AMAZON MKTPLACE 43.12 956.88",
  "order 114-2233445-6667788",
  "04/03/2026 TRANSFER OUT 200.00 756.88",
];

// Two pages: the chain carries across the page break, page 2 reprints its
// header (skipped) and uses parenthesised debits.
const CASE_G_ROWS = [
  { date: "03/01/2026", desc: "OPENING DEPOSIT", amount: 1000.0, balance: 1000.0, suspect: false },
  { date: "03/02/2026", desc: "GROCERY MART", amount: -55.2, balance: 944.8, suspect: false },
  { date: "03/03/2026", desc: "BOOK SHOP", amount: -31.75, balance: 913.05, suspect: false },
  { date: "03/05/2026", desc: "ATM CASH", amount: -100.0, balance: 813.05, suspect: false },
  { date: "03/06/2026", desc: "SALARY", amount: 2000.0, balance: 2813.05, suspect: false },
  { date: "03/07/2026", desc: "RESTAURANT", amount: -64.1, balance: 2748.95, suspect: false },
];
const CASE_G_PAGES = [
  [
    "FIRST NATIONAL BANK",
    "Date Description Amount Balance",
    "03/01/2026 OPENING DEPOSIT 1,000.00 CR 1,000.00",
    "03/02/2026 GROCERY MART 55.20 944.80",
    "03/03/2026 BOOK SHOP 31.75 913.05",
    "Page 1 of 2",
  ],
  [
    "Date Description Amount Balance",
    "03/05/2026 ATM CASH 100.00 813.05",
    "03/06/2026 SALARY 2,000.00 CR 2,813.05",
    "03/07/2026 RESTAURANT (64.10) 2,748.95",
    "Page 2 of 2",
  ],
];

// ---- independent recomputation from ground truth -------------------------
function expectedTotals(rows) {
  let debits = 0;
  let credits = 0;
  for (const row of rows) (row.amount < 0 ? (debits += row.amount) : (credits += row.amount));
  const stated = rows.map((row, index) => (row.balance != null ? index : -1)).filter((index) => index >= 0);
  let chainOk = stated.length >= 2 ? true : null;
  let breakIndex = null;
  for (let k = 1; k < stated.length; k += 1) {
    const prev = stated[k - 1];
    const cur = stated[k];
    let sum = 0;
    for (let i = prev + 1; i <= cur; i += 1) sum += rows[i].amount;
    if (Math.abs(rows[prev].balance + sum - rows[cur].balance) > 0.011) {
      chainOk = false;
      breakIndex = cur;
      break;
    }
  }
  const round2 = (v) => Math.round(v * 100) / 100;
  return {
    hasBalance: stated.length >= 1,
    chainOk,
    chainBreakIndex: breakIndex,
    totalDebits: round2(debits),
    totalCredits: round2(credits),
    netChange: round2(debits + credits),
    suspects: rows.filter((row) => row.suspect).length,
  };
}

// ---- run the engine ------------------------------------------------------
mkdirSync(join(root, ".cache", "engine-js"), { recursive: true });
execFileSync(
  "npx",
  ["tsc", "lib/statement-engine.ts", "--outDir", ".cache/engine-js", "--module", "es2022", "--target", "es2022",
    "--moduleResolution", "bundler", "--ignoreConfig", "--skipLibCheck"],
  { cwd: root, stdio: ["ignore", "ignore", "inherit"] },
);
const engine = await import(pathToFileURL(join(root, ".cache", "engine-js", "statement-engine.js")).href);

// The browser's text step, exercised in node through pdfjs on real PDF bytes.
const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
async function pdfLines(bytes) {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, useWorkerFetch: false }).promise;
  const pages = [];
  for (let p = 1; p <= doc.numPages; p += 1) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    pages.push(engine.linesFromItems(content.items));
  }
  return pages;
}

function checkCase(name, model, truth, pages) {
  const want = expectedTotals(truth);
  const rows = model.rows;
  let rowFault = null;
  if (rows.length !== truth.length) rowFault = `row count ${rows.length}, want ${truth.length}`;
  for (let i = 0; !rowFault && i < truth.length; i += 1) {
    const got = rows[i];
    const exp = truth[i];
    if (!descEq(got.description, exp.desc)) rowFault = `row ${i + 1} desc "${got.description}"`;
    else if (!near(got.amount, exp.amount)) rowFault = `row ${i + 1} amount ${got.amount}, want ${exp.amount}`;
    else if ((got.balance ?? null) !== exp.balance && !(exp.balance != null && near(got.balance, exp.balance))) rowFault = `row ${i + 1} balance ${got.balance}, want ${exp.balance}`;
    else if (Boolean(got.suspicious) !== exp.suspect) rowFault = `row ${i + 1} suspicious ${got.suspicious}, want ${exp.suspect}`;
  }
  record(`${name} rows`, rowFault == null, rowFault ?? "match", "rows", rowFault ?? `${truth.length} rows match ground truth`);
  const totalFault =
    model.hasBalance !== want.hasBalance ? `hasBalance ${model.hasBalance}, want ${want.hasBalance}`
      : model.chainOk !== want.chainOk ? `chainOk ${model.chainOk}, want ${want.chainOk}`
        : model.chainBreakIndex !== want.chainBreakIndex ? `break ${model.chainBreakIndex}, want ${want.chainBreakIndex}`
          : !near(model.totalDebits, want.totalDebits) ? `debits ${model.totalDebits}, want ${want.totalDebits}`
            : !near(model.totalCredits, want.totalCredits) ? `credits ${model.totalCredits}, want ${want.totalCredits}`
              : !near(model.netChange, want.netChange) ? `net ${model.netChange}, want ${want.netChange}`
                : (model.signAmbiguous ?? 0) !== want.suspects ? `suspects ${model.signAmbiguous}, want ${want.suspects}`
                  : (pages != null && model.pages !== pages) ? `pages ${model.pages}, want ${pages}`
                    : null;
  record(`${name} reconciliation`, totalFault == null, totalFault ?? "match", "verdict", totalFault ?? `debits ${model.totalDebits} credits ${model.totalCredits} net ${model.netChange} chain ${model.chainOk}`);
}

// 1. The shipped sample, from its real PDF bytes through pdfjs.
const sampleBytes = readFileSync(join(root, "public", "samples", "sample-checking-statement.pdf"));
const sampleLines = await pdfLines(sampleBytes);
record("sample pdf text", sampleLines.flat().length >= 19, sampleLines.flat().length, "lines", `pdf text layer gives ${sampleLines.flat().length} visual lines`);
checkCase("sample", engine.parseStatementLines(sampleLines), SAMPLE_ROWS, 1);

// 2-6. Layout cases as visual line arrays (what pdfjs hands the parser).
checkCase("credit-debit", engine.parseStatementLines([CASE_A_LINES]), CASE_A_ROWS, 1);
checkCase("day-first", engine.parseStatementLines([CASE_B_LINES]), CASE_B_ROWS, 1);
checkCase("broken-chain", engine.parseStatementLines([CASE_C_LINES]), CASE_C_ROWS, 1);
checkCase("no-balance", engine.parseStatementLines([CASE_D_LINES]), CASE_D_ROWS, 1);
checkCase("wrapped-desc", engine.parseStatementLines([CASE_E_LINES]), CASE_E_ROWS, 1);

// 7. Multi-page: build a real 2-page PDF and run the whole pipeline.
function buildPdf(pagesOfLines) {
  const esc = (s) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const objects = ["<< /Type /Catalog /Pages 2 0 R >>"];
  const kids = [];
  const streamIds = [];
  const pageIds = [];
  const fontId = 3 + pagesOfLines.length * 2;
  objects.push(`<< /Type /Pages /Kids [${pagesOfLines.map((_, i) => `${3 + i * 2} 0 R`).join(" ")}] /Count ${pagesOfLines.length} >>`);
  for (const lines of pagesOfLines) {
    const content = ["BT", "/F1 9 Tf", "14 TL", "72 720 Td", ...lines.map((line) => `(${esc(line)}) Tj T*`), "ET"].join("\n");
    const pageId = 3 + pageIds.length * 2;
    const streamId = pageId + 1;
    pageIds.push(pageId);
    streamIds.push(streamId);
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${streamId} 0 R >>`);
    objects.push(`<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`);
  }
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  let pdf = "%PDF-1.4\n";
  const offsets = [];
  objects.forEach((body, index) => {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefStart = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}
mkdirSync(join(root, ".cache", "fixtures"), { recursive: true });
const multiBytes = buildPdf(CASE_G_PAGES);
writeFileSync(join(root, ".cache", "fixtures", "multipage.pdf"), multiBytes);
const multiLines = await pdfLines(multiBytes);
checkCase("multipage", engine.parseStatementLines(multiLines), CASE_G_ROWS, 2);

// 8. Exports: CSV shape from the engine must equal ground truth rendered
// here, and the XLSX must be a real zip with the rows inside sheet 1.
const modelA = engine.parseStatementLines([CASE_A_LINES]);
const csvWant = ["Date,Description,Amount,Balance"]
  .concat(CASE_A_ROWS.map((r) => `${r.date},${r.desc},${r.amount.toFixed(2)},${r.balance.toFixed(2)}`))
  .join("\r\n") + "\r\n";
const csvGot = engine.rowsToCsv(modelA.rows, true);
record("csv export", csvGot === csvWant, csvGot === csvWant ? "equal" : "differs", "text", `csv ${csvGot.split("\r\n").length - 1} data lines, header ${csvGot.split("\r\n")[0]}`);
const csvShort = engine.rowsToCsv(modelA.rows, false);
record("csv no-balance", csvShort.split("\r\n")[0] === "Date,Description,Amount" && csvShort.split("\r\n")[1]?.endsWith("500.00"), csvShort.split("\r\n")[0], "header", `first data row ${csvShort.split("\r\n")[1]}`);
const xlsx = engine.rowsToXlsx(modelA.rows, true);
const isZip = xlsx[0] === 0x50 && xlsx[1] === 0x4b && xlsx.length > 500;
record("xlsx zip", isZip, isZip ? "PK" : "not zip", "bytes", `${xlsx.length} bytes`);
const sheetXml = Buffer.from(unzipSync(xlsx)["xl/worksheets/sheet1.xml"]).toString("utf8");
const sheetOk = sheetXml.includes("SALARY FEB") && sheetXml.includes("<v>2350</v>") && sheetXml.includes("<v>2595.75</v>");
record("xlsx sheet", sheetOk, sheetOk ? "rows present" : "rows missing", "xml", `sheet1 has ${sheetXml.split("<row").length - 1} rows`);

if (failed) {
  console.error("MEASURE FAILED: a measurement is outside its bounds");
  process.exit(1);
}
console.log("MEASURE OK: engine matches ground truth on every case");
