// Generates the bundled sample statement the tool's "Try a sample statement"
// action converts. A minimal single-page PDF with a real text layer, written
// by hand so the file stays a few kilobytes. The transaction lines are chosen
// so lib/statement-engine.ts parses them into a balanced chain with exactly
// one unsigned (suspicious) row. Run: node scripts/make-sample-pdf.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "..", "public", "samples", "sample-checking-statement.pdf");

const lines = [
  "RIVERSIDE COMMUNITY BANK",
  "412 Harbor Road, Springfield  -  Member FDIC",
  "Business Checking Statement",
  "Account number: 0004127893",
  "Statement period: January 2026",
  "Page 1 of 1",
  "",
  "Date   Description   Amount   Balance",
  "01/02/2026   Deposit - payroll ACME Corp   2,418.50 CR   2,418.50",
  "01/03/2026   Card purchase Riverside Cafe   34.20   2,384.30",
  "01/05/2026   Direct deposit - invoice payment   1,200.00 CR   3,584.30",
  "01/07/2026   Card purchase Hardware Supply Co   89.99   3,494.31",
  "01/09/2026   Monthly service fee   5.00   3,489.31",
  "01/12/2026   ATM withdrawal Main Street   60.00   3,429.31",
  "01/14/2026   Refund Online Retailer   23.49 CR   3,452.80",
  "01/16/2026   Card purchase Office Supply Depot   112.64   3,340.16",
  "01/18/2026   Wire transfer - received   850.00 CR   4,190.16",
  "01/21/2026   Check payment Water Utility   76.40   4,113.76",
  "01/23/2026   Card purchase Gas Station   45.00",
  "",
  "Questions about this statement? Call the number on the back of your card.",
];

const esc = (s) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
const content = [
  "BT",
  "/F1 9 Tf",
  "14 TL",
  "72 720 Td",
  ...lines.map((line) => `(${esc(line)}) Tj T*`),
  "ET",
].join("\n");

const objects = [
  "<< /Type /Catalog /Pages 2 0 R >>",
  "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
  "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  `<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`,
];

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

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, Buffer.from(pdf, "latin1"));
console.log(`wrote ${out} (${Buffer.byteLength(pdf, "latin1")} bytes, ${lines.filter(Boolean).length} lines)`);
