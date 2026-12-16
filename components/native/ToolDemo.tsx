import type { CSSProperties } from "react";

// The hero demo (owner request: tool left, animated "what you get" demo right).
// Pure CSS/SVG animation on one shared timeline (var(--demo-t)): step chips
// light up in order, a mock terminal reads a statement with an amber extract
// progress, skeleton rows type in, then the result counters appear. No video,
// no audio, no JavaScript; the whole card is decorative (aria-hidden) and
// described once by the wrapper's aria-label. Reduced motion shows the final
// frame instead.
const DEMO_TIMELINE = `
@keyframes demoChip1 { 0%, 3% { background: var(--surface-soft); border-color: var(--line); color: var(--desk-quiet); } 5%, 100% { background: var(--primary); border-color: var(--primary); color: #FFFFFF; } }
@keyframes demoChip2 { 0%, 16% { background: var(--surface-soft); border-color: var(--line); color: var(--desk-quiet); } 18%, 100% { background: var(--primary); border-color: var(--primary); color: #FFFFFF; } }
@keyframes demoChip3 { 0%, 74% { background: var(--surface-soft); border-color: var(--line); color: var(--desk-quiet); } 76%, 100% { background: var(--primary); border-color: var(--primary); color: #FFFFFF; } }
@keyframes demoShow4 { 0%, 4% { opacity: 0; } 6%, 100% { opacity: 1; } }
@keyframes demoShow16 { 0%, 16% { opacity: 0; } 18%, 100% { opacity: 1; } }
@keyframes demoShow70 { 0%, 70% { opacity: 0; } 72%, 100% { opacity: 1; } }
@keyframes demoShow76 { 0%, 76% { opacity: 0; } 78%, 100% { opacity: 1; } }
@keyframes demoShow80 { 0%, 80% { opacity: 0; } 84%, 100% { opacity: 1; } }
@keyframes demoBar { 0%, 18% { width: 0%; } 70%, 100% { width: 100%; } }
@keyframes demoPct12 { 0%, 20% { opacity: 0; } 22%, 29% { opacity: 1; } 31%, 100% { opacity: 0; } }
@keyframes demoPct38 { 0%, 31% { opacity: 0; } 33%, 43% { opacity: 1; } 45%, 100% { opacity: 0; } }
@keyframes demoPct64 { 0%, 45% { opacity: 0; } 47%, 55% { opacity: 1; } 57%, 100% { opacity: 0; } }
@keyframes demoPct87 { 0%, 57% { opacity: 0; } 59%, 66% { opacity: 1; } 68%, 100% { opacity: 0; } }
@keyframes demoPct100 { 0%, 68% { opacity: 0; } 70%, 100% { opacity: 1; } }
@keyframes demoLine1 { 0%, 26% { width: 0; } 34%, 100% { width: 88%; } }
@keyframes demoLine2 { 0%, 30% { width: 0; } 38%, 100% { width: 72%; } }
@keyframes demoLine3 { 0%, 34% { width: 0; } 42%, 100% { width: 92%; } }
@keyframes demoLine4 { 0%, 38% { width: 0; } 46%, 100% { width: 58%; } }
@keyframes demoLine5 { 0%, 42% { width: 0; } 50%, 100% { width: 78%; } }
@keyframes demoFade { 0%, 88% { opacity: 1; } 97%, 100% { opacity: 0; } }
`;

export default function ToolDemo() {
  return (
    <div
      className="ss-demo"
      role="img"
      aria-label="Animated preview of the converter: a statement PDF is read in the browser, transactions are extracted with a progress bar, the balance check passes, and the result is 3 pages, 71 transactions, ready to export."
      style={{ "--demo-t": "9s" } as CSSProperties}
    >
      <style>{DEMO_TIMELINE}</style>
      <div className="ss-demo-card" aria-hidden="true">
        <div className="ss-demo-chips">
          <span className="ss-demo-chip ss-demo-chip-1">Upload</span>
          <span className="ss-demo-arrow">→</span>
          <span className="ss-demo-chip ss-demo-chip-2">Extract</span>
          <span className="ss-demo-arrow">→</span>
          <span className="ss-demo-chip ss-demo-chip-3">Export</span>
        </div>
        <div className="ss-demo-term">
          <div className="ss-demo-term-head">
            <i /><i /><i />
            <span>statement.pdf · in your browser</span>
          </div>
          <div className="ss-demo-term-body">
            <p className="ss-demo-log ss-demo-log-1">Reading statement.pdf</p>
            <div className="ss-demo-extract ss-demo-log-2">
              <p className="ss-demo-log">Extracting transactions…</p>
              <div className="ss-demo-bar"><span /></div>
              <div className="ss-demo-pct">
                <span className="ss-demo-pct-n ss-demo-pct-12">12%</span>
                <span className="ss-demo-pct-n ss-demo-pct-38">38%</span>
                <span className="ss-demo-pct-n ss-demo-pct-64">64%</span>
                <span className="ss-demo-pct-n ss-demo-pct-87">87%</span>
                <span className="ss-demo-pct-n ss-demo-pct-100">100%</span>
              </div>
            </div>
            <div className="ss-demo-lines">
              <span className="ss-demo-line ss-demo-line-1" />
              <span className="ss-demo-line ss-demo-line-2" />
              <span className="ss-demo-line ss-demo-line-3" />
              <span className="ss-demo-line ss-demo-line-4" />
              <span className="ss-demo-line ss-demo-line-5" />
            </div>
            <p className="ss-demo-log ss-demo-log-3">✓ Balance check passed</p>
            <p className="ss-demo-log ss-demo-log-4">statement.xlsx ready</p>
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
