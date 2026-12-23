import type { CSSProperties } from "react";

// The hero demo (owner request: tool left, a *simplified* "upload -> result"
// animation right, modelled on the reference site's demo video). One mock
// bank statement PDF page slides into the upload zone with a brief progress
// bar, then the view cross-fades straight to the finished result: a clean
// transaction table plus an export badge and the result counters. Pure
// CSS/SVG on one shared timeline (var(--demo-t)); no video, no audio, no
// JavaScript; the whole card is decorative (aria-hidden) and described once
// by the wrapper's aria-label. Reduced motion shows the final frame.
const DEMO_TIMELINE = `
@keyframes demoPdfIn { 0% { opacity: 0; transform: translateY(-12px) scale(.97); } 7%, 100% { opacity: 1; transform: none; } }
@keyframes demoUpBar { 0%, 8% { width: 0%; } 26%, 100% { width: 100%; } }
@keyframes demoSceneUpload { 0%, 26% { opacity: 1; visibility: visible; } 30%, 92% { opacity: 0; visibility: hidden; } 100% { opacity: 1; visibility: visible; } }
@keyframes demoSceneResult { 0%, 30% { opacity: 0; visibility: hidden; } 34%, 92% { opacity: 1; visibility: visible; } 100% { opacity: 0; visibility: hidden; } }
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

export default function ToolDemo() {
  return (
    <div
      className="ss-demo"
      role="img"
      aria-label="Animated preview of the converter: a sample bank statement PDF is uploaded, and the finished result appears right away — a clean transaction table exported to statement.xlsx, with 3 pages, 71 transactions and a passed balance check."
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
