import type { CSSProperties } from "react";

// The hero demo (owner request: tool left, a *simplified* "upload -> result"
// animation right, modelled on the reference site's demo video). One mock
// bank statement PDF page slides into the upload zone with a brief progress
// bar, then the view cross-fades to the finished XLSX table and its CSV
// equivalent, with the result counters below. Pure CSS/SVG on one shared
// timeline (var(--demo-t)); no video, no audio, no JavaScript; the whole card
// is decorative (aria-hidden) and described once by the wrapper's aria-label.
// Reduced motion shows the final CSV frame.
const DEMO_TIMELINE = `
@keyframes demoPdfIn { 0% { opacity: 0; transform: translateY(-12px) scale(.97); } 7%, 100% { opacity: 1; transform: none; } }
@keyframes demoUpBar { 0%, 8% { width: 0%; } 22%, 100% { width: 100%; } }
@keyframes demoSceneUpload { 0%, 22% { opacity: 1; } 26%, 94% { opacity: 0; } 100% { opacity: 1; } }
@keyframes demoSceneResult { 0%, 22% { opacity: 0; } 26%, 52% { opacity: 1; } 56%, 100% { opacity: 0; } }
@keyframes demoSceneCsv { 0%, 52% { opacity: 0; } 56%, 90% { opacity: 1; } 94%, 100% { opacity: 0; } }
@keyframes demoSceneStats { 0%, 22% { opacity: 0; } 26%, 90% { opacity: 1; } 94%, 100% { opacity: 0; } }
`;

const PDF_ROWS = [
  ["01 Jun", "Grocery Mart", "-54.20"],
  ["03 Jun", "Payroll", "+2,150.00"],
  ["05 Jun", "Cafe Aurelia", "-8.75"],
];

const RESULT_ROWS = [
  ["Jun 01", "Grocery Mart", "-54.20", false],
  ["Jun 03", "Payroll deposit", "+2,150.00", true],
  ["Jun 05", "Cafe Aurelia", "-8.75", false],
  ["Jun 08", "City Utilities", "-96.40", false],
  ["Jun 12", "Riverside Bookshop", "-23.10", false],
  ["Jun 15", "ATM withdrawal", "-60.00", false],
];

// Render the CSV as ordinary page text, using the table's first three rows
// verbatim so the two output scenes cannot drift apart.
const CSV_TEXT = [
  "Date,Description,Amount",
  ...RESULT_ROWS.slice(0, 3).map((row) =>
    row.slice(0, 3).map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","),
  ),
].join("\n");

export default function ToolDemo() {
  return (
    <div
      className="ss-demo"
      role="img"
      aria-label="Animated preview of the converter: a sample bank statement PDF is uploaded, and the finished result appears right away — a clean transaction table exported to statement.xlsx and statement.csv, with 3 pages, 71 transactions and a passed balance check."
      style={{ "--demo-t": "9s" } as CSSProperties}
    >
      <style>{DEMO_TIMELINE}</style>
      <div className="ss-demo-card" aria-hidden="true">
        <div className="ss-demo-stage">
          <div className="ss-demo-scene ss-demo-scene-upload">
            <div className="ss-demo-pdf">
              <div className="ss-demo-pdf-head">
                <strong className="ss-demo-pdf-bank">First National Bank</strong>
                <span className="ss-demo-pdf-file">Sample Statement.pdf</span>
              </div>
              {PDF_ROWS.map(([date, desc, amount]) => (
                <div className="ss-demo-pdf-row" key={desc}>
                  <span>{date}</span>
                  <span>{desc}</span>
                  <span>{amount}</span>
                </div>
              ))}
            </div>
            <div className="ss-demo-upbar"><span /></div>
          </div>
          <div className="ss-demo-scene ss-demo-scene-result">
            <div className="ss-demo-export">Exported to statement.xlsx</div>
            <table className="ss-demo-table">
              <thead>
                <tr><th>Date</th><th>Description</th><th>Amount</th></tr>
              </thead>
              <tbody>
                {RESULT_ROWS.map(([date, desc, amount, credit]) => (
                  <tr key={date as string}>
                    <td>{date}</td>
                    <td>{desc}</td>
                    <td className={credit ? "pos" : "neg"}>{amount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="ss-demo-scene ss-demo-scene-csv">
            <div className="ss-demo-export">Exported to statement.csv</div>
            <pre className="ss-demo-csv">{CSV_TEXT}</pre>
          </div>
        </div>
        <div className="ss-demo-stats">
          <div className="ss-demo-stat"><strong>3</strong><span>pages</span></div>
          <div className="ss-demo-stat"><strong>71</strong><span>transactions</span></div>
          <div className="ss-demo-stat"><strong>100%</strong><span>balance check</span></div>
        </div>
      </div>
    </div>
  );
}
