// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
//
// Design direction: "ledger navy & the reconciliation seal". A deep navy
// ground carries the pages; the working tool is a white desk card; amber is
// reserved for the reconciliation seal, the not-ready primary state and focus
// rings. The primary button is navy solid - never gold, never opacity-faded.
export const recipeStyles: string = `
:root {
  --background: #0D2436;
  --background-deep: #0A1D2C;
  --band: #11314A;
  --surface: #FFFFFF;
  --surface-alt: #F4F7F9;
  --surface-soft: #F8FAFC;
  --text: color-mix(in srgb, var(--text-inverse) 88%, var(--background));
  --text-inverse: #F2F6F9;
  --text-muted: color-mix(in srgb, var(--text-inverse) 72%, var(--background));
  --desk-body: #14283A;
  --desk-quiet: #55677B;
  --muted: #4A6072;
  --line: #D3DDE4;
  --line-strong: #7E96A9;
  --on-navy-muted: #B9CBD9;
  --on-navy-soft: #8FA9BE;
  --navy-line: #24425C;
  --accent: #E8A93C;
  --on-accent: #13293D;
  --accent-strong: #B87F14;
  --accent-deep: #96660F;
  --accent-soft: #FBF3E2;
  --accent-line: #E4C77F;
  --primary: #123049;
  --primary-hover: #1A3D5C;
  --primary-active: #0E2A40;
  --ok: #0E7A5F;
  --ok-ink: #0B5C48;
  --ok-soft: #E2F2EC;
  --warn: #B87F14;
  --bad: #B3402A;
  --bad-ink: #8F2F1D;
  --bad-soft: #FBEAE6;
  --bad-line: #EBC3B8;
  --secondary: #FFFFFF;
  --secondary-ink: color-mix(in srgb, var(--text-inverse) 88%, var(--background));
  --secondary-soft: #EDF3F8;
  --secondary-line: #7E96A9;
  --link-on-navy: #A7C7E6;
  --radius: 16px;
  --radius-control: 10px;
  --font-text: "Public Sans", ui-sans-serif, system-ui, "Segoe UI", Helvetica, Arial, sans-serif;
  --font-display: "Albert Sans", "Public Sans", ui-sans-serif, system-ui, sans-serif;
}

*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  background: var(--background);
  color: var(--text);
  font-family: var(--font-text);
  font-size: 16px;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}
img, svg { display: block; max-width: 100%; }
button { font: inherit; }
h1, h2, h3, h4, p, ul, ol, figure { margin: 0; }
a { color: var(--link-on-navy); }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.ss-tool :focus-visible, .ss-closing-card :focus-visible, .ss-page-light :focus-visible { outline-color: var(--primary); }

.ss-vh {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
}
.ss-shell { max-width: 1120px; margin: 0 auto; padding-left: 20px; padding-right: 20px; }
/* Placed straight in <main> (the frame's named-line grid) .ss-shell is a grid
   item: auto margins would stop it stretching and shrink it to fit-content.
   There it fills the feature line like the sections do; inside a section it
   keeps the centred 1120 cap. */
main > .ss-shell { max-width: none; margin-left: 0; margin-right: 0; }

/* Skip link */
.ss-skip {
  position: absolute; left: 16px; top: -52px; z-index: 60;
  background: var(--accent); color: var(--on-accent);
  font: 600 14px/1 var(--font-text); padding: 12px 16px;
  border-radius: 10px; text-decoration: none;
}
.ss-skip:focus, .ss-skip:focus-visible { top: 12px; }

/* Header */
.ss-header-row { display: flex; align-items: center; gap: 18px; padding-top: 14px; padding-bottom: 14px; }
.ss-wordmark {
  display: flex; align-items: center; gap: 10px;
  color: var(--text-inverse); font-family: var(--font-display);
  font-size: 16.5px; font-weight: 700; letter-spacing: -0.2px;
  text-decoration: none; white-space: nowrap;
}
.ss-wordmark img { width: 28px; height: 28px; }
.ss-nav { display: flex; align-items: center; gap: 4px; }
.ss-nav a {
  color: var(--on-navy-muted); text-decoration: none;
  font-size: 15px; font-weight: 500; padding: 10px 12px; border-radius: 8px;
}
.ss-nav a:hover { color: var(--text-inverse); background: rgba(255,255,255,.07); }
.ss-nav a[aria-current="page"] { color: var(--text-inverse); background: rgba(255,255,255,.12); }
.ss-header-end { margin-left: auto; display: flex; align-items: center; gap: 10px; }

/* Footer */
.ss-footer { margin-top: 46px; background: var(--background-deep); }
.ss-footer-inner { display: grid; grid-template-columns: 1.5fr 1fr 1fr 1fr; gap: 28px; padding-top: 34px; padding-bottom: 8px; }
.ss-footer-brand {
  display: inline-flex; align-items: center; gap: 10px;
  color: var(--text-inverse); font-family: var(--font-display);
  font-weight: 700; font-size: 16px; text-decoration: none;
}
.ss-footer-brand img { width: 24px; height: 24px; }
.ss-footer-note { color: var(--on-navy-soft); font-size: 13.5px; line-height: 1.55; max-width: 46ch; margin-top: 12px; }
.ss-footer-group h2 { font-size: 13px; font-weight: 600; color: #CFE0EE; margin-bottom: 10px; font-family: var(--font-text); }
.ss-footer-group a { display: block; color: var(--on-navy-muted); text-decoration: none; font-size: 14.5px; padding: 5px 0; }
.ss-footer-group a:hover { color: var(--text-inverse); text-decoration: underline; }
.ss-footer-small { display: flex; flex-wrap: wrap; gap: 8px 22px; justify-content: space-between; padding-top: 18px; padding-bottom: 24px; color: var(--on-navy-soft); font-size: 13px; }

/* Hero */
.ss-hero-head { padding-top: 30px; padding-bottom: 16px; }
.ss-hero-kicker { font-size: 14.5px; font-weight: 500; color: var(--on-navy-soft); }
.ss-hero-display {
  font-family: var(--font-display); font-size: clamp(26px, 3.4vw, 36px);
  line-height: 1.14; font-weight: 600; letter-spacing: -0.4px;
  color: var(--text-inverse); text-wrap: balance;
}
.ss-hero-intro { padding-top: 16px; }
.ss-hero-intro p { max-width: 74ch; color: var(--on-navy-muted); font-size: 15.5px; }

/* Buttons */
button.ss-primary, a.ss-primary {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  background: var(--primary); color: #FFFFFF;
  border: 1px solid var(--primary); border-radius: var(--radius-control);
  font-family: var(--font-text); font-size: 15px; font-weight: 600; line-height: 1;
  padding: 0 22px; min-height: 48px; cursor: pointer; text-decoration: none;
  transition: background-color .15s ease;
}
button.ss-primary:hover, a.ss-primary:hover { background: var(--primary-hover); border-color: var(--primary-hover); }
button.ss-primary:active, a.ss-primary:active { background: var(--primary-active); }
button.ss-primary[aria-disabled="true"] {
  background: var(--accent); border-color: var(--accent-strong);
  color: var(--on-accent); cursor: not-allowed;
}
button.ss-primary[aria-disabled="true"]:hover { background: var(--accent); border-color: var(--accent-strong); }
button.ss-primary:disabled { background: var(--primary); color: #FFFFFF; border-color: var(--primary); cursor: progress; }
button.ss-secondary {
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--surface); color: var(--primary);
  border: 1px solid var(--secondary-line); border-radius: var(--radius-control);
  font-family: var(--font-text); font-size: 14.5px; font-weight: 600;
  padding: 0 18px; min-height: 44px; cursor: pointer;
  transition: background-color .15s ease, border-color .15s ease;
}
button.ss-secondary:hover { background: var(--secondary-soft); border-color: var(--primary); }
button.ss-secondary:active { background: #DFEAF2; }
.ss-quiet {
  background: none; border: none; color: var(--primary);
  font-family: var(--font-text); font-size: 14px; font-weight: 600;
  text-decoration: underline; text-underline-offset: 3px;
  padding: 10px 6px; cursor: pointer; border-radius: 6px;
}
.ss-quiet:hover { color: var(--primary-hover); }
.ss-quiet:disabled { color: #7E96A9; cursor: not-allowed; text-decoration: none; }
.ss-sample-btn { align-self: flex-start; }

/* Tool card */
.ss-tool { background: var(--surface); color: var(--desk-body); border: 1px solid #2C4E6B; border-radius: var(--radius); }
.ss-tool-body { display: grid; grid-template-columns: minmax(280px, 5fr) minmax(300px, 7fr); gap: 24px; padding: 24px; }
.ss-tool-part { display: flex; flex-direction: column; gap: 12px; min-width: 0; }

/* Choose-file zone */
.ss-drop {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
  text-align: center; border: 1.5px dashed var(--line-strong); border-radius: 12px;
  padding: 36px 18px; cursor: pointer; min-height: 236px;
  transition: border-color .15s ease, background-color .15s ease;
}
.ss-drop:hover { border-color: var(--primary); background: var(--surface-alt); }
.ss-drop:focus-within { outline: 2px solid var(--primary); outline-offset: 2px; }
.ss-drop.is-dragover { border-color: var(--accent-strong); background: var(--accent-soft); }
.ss-drop-lead { font-size: 16px; font-weight: 600; color: var(--desk-body); }
.ss-drop-or { font-size: 15px; color: var(--desk-quiet); }
.ss-drop-arrow { color: #7E96A9; }
.ss-file-hint { font-size: 13.5px; line-height: 1.5; color: var(--desk-quiet); max-width: 36ch; }
.ss-file-input { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }

/* Chosen file chip */
.ss-chosen { display: flex; align-items: center; gap: 12px; background: var(--surface-alt); border: 1px solid var(--line); border-radius: 12px; padding: 13px 14px; }
.ss-chosen-icon { color: var(--primary); flex: none; }
.ss-chosen-text { min-width: 0; }
.ss-chosen-name { font-weight: 600; font-size: 14.5px; overflow-wrap: anywhere; }
.ss-chosen-meta { color: var(--desk-quiet); font-size: 13px; margin-top: 2px; }
.ss-chosen .ss-quiet { margin-left: auto; flex: none; }

/* Progress */
.ss-progress { display: flex; flex-direction: column; gap: 10px; padding-top: 6px; }
.ss-stage { font-size: 14.5px; font-weight: 600; color: var(--primary); }
.ss-bar { height: 8px; background: #E3EAF0; border-radius: 999px; overflow: hidden; }
.ss-bar i { display: block; height: 100%; width: 0%; background: var(--primary); border-radius: 999px; transition: width .25s ease; }
.ss-steps { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 7px; font-size: 13.5px; color: var(--desk-quiet); }
.ss-steps li { display: flex; align-items: baseline; gap: 8px; }
.ss-steps li::before { content: "\\25CB"; font-size: 11px; color: #9FB1C1; }
.ss-steps li.done { color: var(--desk-body); }
.ss-steps li.done::before { content: "\\2713"; color: var(--primary); font-weight: 700; font-size: 12px; }

/* Result */
.ss-result { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.ss-recon { display: flex; flex-wrap: wrap; gap: 8px; }
.ss-recon > div { background: #EDF3F8; border-radius: 9px; padding: 8px 12px 9px; }
.ss-recon span { display: block; font-size: 12px; color: var(--muted); line-height: 1.3; }
.ss-recon b { display: block; font-size: 14.5px; color: var(--desk-body); font-variant-numeric: tabular-nums; margin-top: 2px; }
.ss-seal {
  align-self: center; background: var(--accent); color: var(--on-accent);
  border-radius: 999px; padding: 9px 14px; font-size: 13.5px; font-weight: 700; white-space: nowrap;
}
.ss-seal.is-off { background: #F6DAD3; color: #7E2716; }
.ss-seal.is-idle { background: #E3EAF0; color: var(--desk-quiet); }

/* Result table */
.ss-tablewrap { overflow: auto; max-height: 240px; background: var(--surface-soft); border-radius: 10px; }
table.ss-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 14px; }
.ss-table th {
  position: sticky; top: 0; z-index: 1; background: #EAF1F6; color: var(--desk-quiet);
  font-size: 12.5px; font-weight: 600; text-align: left; padding: 8px 10px;
}
.ss-table th.num { text-align: right; }
.ss-table td { border-top: 1px solid #E4EBF1; padding: 1px 4px; vertical-align: top; }
.ss-table tr.is-suspect { background: #FBF3E1; }
.ss-table tr.is-suspect .ss-cell:hover { background: #F3E8CD; }
.ss-table tr.is-break { background: #F9E7E2; }
.ss-table tr.is-break .ss-cell:hover { background: #F2DCD4; }
.ss-break-note { color: #7E2716; }
.ss-cell {
  width: 100%; min-width: 0; border: none; background: transparent; color: var(--desk-body);
  font: inherit; padding: 6px; border-radius: 6px;
}
.ss-cell:hover { background: #E7EFF5; }
.ss-cell:focus-visible { outline: 2px solid var(--primary); outline-offset: -2px; background: #FFFFFF; }
.ss-cell.num { text-align: right; font-variant-numeric: tabular-nums; }
td.is-debit .ss-cell { color: var(--bad); }
td.is-credit .ss-cell { color: var(--ok-ink); }

/* Exports and more options */
.ss-exports { display: flex; flex-wrap: wrap; gap: 10px; }
.ss-export-hint { font-size: 13px; line-height: 1.5; color: var(--desk-quiet); }
.ss-tool-more { margin-top: 2px; }
.ss-tool-more summary { cursor: pointer; color: var(--primary); font-size: 14px; font-weight: 600; padding: 9px 2px; border-radius: 6px; }
.ss-tool-more summary:hover { color: var(--primary-hover); }
.ss-more-row { display: flex; align-items: center; gap: 10px; padding: 2px 2px 10px; font-size: 14px; color: var(--desk-body); }
.ss-more-row input[type="checkbox"] { width: 18px; height: 18px; accent-color: var(--primary); }

/* Convert row and errors */
.ss-convert-row { padding: 0 24px 24px; }
.ss-convert { width: 100%; min-height: 50px; font-size: 16px; }
.ss-convert-miss { font-weight: 500; }
.ss-error {
  background: var(--bad-soft); color: var(--bad-ink); border-radius: 10px;
  padding: 12px 14px; font-size: 14px; line-height: 1.55;
  display: flex; flex-direction: column; align-items: flex-start; gap: 4px;
}
.ss-error .ss-error-link {
  background: none; border: none; padding: 6px 0; color: var(--bad-ink);
  font-family: var(--font-text); font-size: 14px; font-weight: 600;
  text-decoration: underline; text-underline-offset: 3px; cursor: pointer; text-align: left;
}

/* Sections below the tool */
.ss-section { padding: 36px 0; }
.ss-section.ss-band { background: var(--band); }
.ss-section h2 {
  font-family: var(--font-display); font-size: 23px; line-height: 1.25;
  font-weight: 600; letter-spacing: -0.2px; color: var(--text-inverse);
  margin-bottom: 10px; text-wrap: balance;
}
.ss-lede { max-width: 66ch; color: var(--on-navy-muted); margin-bottom: 18px; }
.ss-lede p { margin-bottom: 10px; }
.ss-prose { max-width: 66ch; color: var(--on-navy-muted); }
.ss-prose p { margin-bottom: 14px; }
.ss-prose > :last-child { margin-bottom: 0; }
.ss-prose a, .ss-lede a, .ss-faq-a a { color: var(--link-on-navy); text-underline-offset: 3px; }
.ss-cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 20px 28px; }
.ss-cols h3 { font-family: var(--font-display); font-size: 16px; font-weight: 600; color: var(--text-inverse); margin-bottom: 6px; }
.ss-cols p { font-size: 15px; line-height: 1.6; color: var(--on-navy-muted); }
.ss-steps-flow { list-style: none; counter-reset: step; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 20px 28px; }
.ss-steps-flow li { counter-increment: step; }
.ss-steps-flow li::before {
  content: counter(step); display: inline-flex; align-items: center; justify-content: center;
  width: 27px; height: 27px; border-radius: 999px; background: #1B3A55; color: #CFE0EE;
  font-size: 13.5px; font-weight: 700; margin-bottom: 9px;
}
.ss-steps-flow h3 { font-family: var(--font-display); font-size: 16px; font-weight: 600; color: var(--text-inverse); margin-bottom: 6px; }
.ss-steps-flow p { font-size: 15px; line-height: 1.6; color: var(--on-navy-muted); }

/* Document tables */
.ss-scroll { overflow-x: auto; }
.ss-doc-caption { font-size: 14px; font-weight: 600; color: #CFE0EE; margin-bottom: 8px; }
table.ss-doc { width: 100%; border-collapse: collapse; font-size: 14.5px; color: var(--on-navy-muted); }
.ss-doc th { text-align: left; font-size: 13px; font-weight: 600; color: #CFE0EE; background: #16374F; padding: 9px 12px; }
.ss-doc td { border-top: 1px solid var(--navy-line); padding: 9px 12px; vertical-align: top; }
.ss-checked { margin-top: 8px; font-size: 13px; color: var(--on-navy-soft); }

/* Closing card and CTAs */
.ss-closing-card { background: var(--surface); color: var(--desk-body); border-radius: var(--radius); padding: 26px; }
.ss-closing-card h2 { color: var(--desk-body); }
.ss-closing-card .ss-lede, .ss-closing-card .ss-prose { color: var(--desk-quiet); }
.ss-closing-card .ss-cols h3, .ss-closing-card .ss-steps-flow h3 { color: var(--desk-body); }
.ss-closing-card .ss-cols p, .ss-closing-card .ss-steps-flow p { color: var(--desk-quiet); }
.ss-closing-card a { color: var(--primary); }
.ss-closing-card .ss-doc-caption { color: var(--desk-body); }
.ss-closing-card .ss-checked { color: var(--desk-quiet); }
.ss-cta-row { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 20px; }
a.ss-cta {
  display: inline-flex; align-items: center; justify-content: center;
  min-height: 48px; padding: 0 22px; border-radius: var(--radius-control);
  background: var(--primary); border: 1px solid var(--primary); color: #FFFFFF;
  font-size: 15px; font-weight: 600; text-decoration: none;
  transition: background-color .15s ease;
}
a.ss-cta:hover { background: var(--primary-hover); }
a.ss-cta:active { background: var(--primary-active); }
a.ss-cta-ghost { background: transparent; border: 1px solid #3D5B76; color: var(--text-inverse); }
a.ss-cta-ghost:hover { background: rgba(255,255,255,.06); border-color: #5A7CA0; }
.ss-closing-card a.ss-cta-ghost { border-color: var(--secondary-line); color: var(--primary); }
.ss-closing-card a.ss-cta-ghost:hover { background: var(--secondary-soft); border-color: var(--primary); }
/* Ghost CTAs sit inside a light page too (contact, legal docs): dark ink and
   a navy edge there, light ink only on the navy ground. */
.ss-page-light a.ss-cta-ghost { border-color: var(--primary); color: var(--primary); }
.ss-page-light a.ss-cta-ghost:hover { background: var(--secondary-soft); border-color: var(--primary-hover); color: var(--primary-hover); }

/* FAQ — one ruled look on every page; the frame kit draws the rules on bare details (borders, +/− marker, row padding),
   this only sets type and colour so the same look works on the navy band and the light pages. */
.ss-faq-list { display: flex; flex-direction: column; }
.ss-faq-list details { border-block-end-color: var(--navy-line); }
.ss-faq-list summary {
  font-family: var(--font-display); font-size: 15.5px; font-weight: 600; color: var(--text-inverse);
}
.ss-faq-a { padding-bottom: 16px; max-width: 68ch; color: var(--on-navy-muted); line-height: 1.6; }
.ss-back-tool { display: inline-block; margin-top: 16px; color: var(--link-on-navy); font-weight: 600; font-size: 14.5px; text-underline-offset: 3px; }

/* Light inner pages */
.ss-page-light { background: var(--surface); color: var(--desk-body); padding-bottom: 10px; }
.ss-page-light .ss-section h2 { color: var(--desk-body); }
.ss-page-light .ss-lede, .ss-page-light .ss-prose { color: var(--desk-quiet); }
.ss-page-light .ss-prose a, .ss-page-light .ss-lede a, .ss-page-light .ss-faq-a a { color: var(--primary); }
.ss-page-light .ss-cols h3, .ss-page-light .ss-steps-flow h3 { color: var(--desk-body); }
.ss-page-light .ss-cols p, .ss-page-light .ss-steps-flow p { color: var(--desk-quiet); }
.ss-page-light .ss-section.ss-band { background: var(--surface-alt); }
.ss-page-light .ss-doc-caption { color: var(--desk-body); }
.ss-page-light table.ss-doc { color: var(--desk-body); }

/* Hero split (owner request): tool card left ~58%, looping demo right; on
   mobile the columns stack with the tool first (it is first in the DOM). */
.ss-hero-split {
  display: grid; grid-template-columns: minmax(0, 58fr) minmax(0, 42fr);
  gap: 24px; align-items: stretch; max-width: 1120px; margin: 0 auto;
}
.ss-hero-tool, .ss-hero-demo { min-width: 0; }
.ss-hero-demo { display: flex; }
.ss-hero-demo > * { flex: 1 1 auto; min-width: 0; }
@media (max-width: 960px) {
  .ss-hero-split { grid-template-columns: minmax(0, 1fr); }
}

/* The demo card: white desk card, navy terminal panel, amber only for the
   extract progress; the whole loop runs on the --demo-t timeline. */
.ss-demo-card {
  display: flex; flex-direction: column; gap: 14px; width: 100%;
  background: var(--surface); color: var(--desk-body);
  border: 1px solid #2C4E6B; border-radius: var(--radius); padding: 18px;
  animation: demoFade var(--demo-t) infinite;
}
.ss-demo-chips { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.ss-demo-chip {
  font-family: var(--font-text); font-size: 13px; font-weight: 700; letter-spacing: .02em;
  padding: 7px 14px; border-radius: 999px; border: 1px solid var(--line);
  background: var(--surface-soft); color: var(--desk-quiet);
  animation: demoChip1 var(--demo-t) infinite;
}
.ss-demo-chip-2 { animation-name: demoChip2; }
.ss-demo-chip-3 { animation-name: demoChip3; }
.ss-demo-arrow { color: #7E96A9; font-size: 13px; flex: none; }
.ss-demo-term { background: var(--background-deep); border: 1px solid #1D3A52; border-radius: 10px; overflow: hidden; }
.ss-demo-term-head { display: flex; align-items: center; gap: 6px; padding: 9px 12px; background: rgba(255, 255, 255, .05); }
.ss-demo-term-head i { width: 9px; height: 9px; border-radius: 50%; background: #3A5A78; }
.ss-demo-term-head span { margin-left: 8px; font-size: 12px; color: #9FB9CD; }
.ss-demo-term-body {
  padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 8px;
  font-size: 12.5px; color: #C8DCEA; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
.ss-demo-log { margin: 0; }
.ss-demo-log-1 { animation: demoShow4 var(--demo-t) infinite; }
.ss-demo-log-2 { display: flex; flex-direction: column; gap: 6px; animation: demoShow16 var(--demo-t) infinite; }
.ss-demo-bar { height: 7px; background: rgba(255, 255, 255, .12); border-radius: 999px; overflow: hidden; }
.ss-demo-bar span { display: block; height: 100%; background: var(--accent); border-radius: 999px; animation: demoBar var(--demo-t) infinite; }
.ss-demo-pct { position: relative; height: 1.1em; min-width: 4em; color: var(--accent); font-weight: 700; }
.ss-demo-pct-n { position: absolute; inset: 0 auto auto 0; }
.ss-demo-pct-12 { animation: demoPct12 var(--demo-t) infinite; }
.ss-demo-pct-38 { animation: demoPct38 var(--demo-t) infinite; }
.ss-demo-pct-64 { animation: demoPct64 var(--demo-t) infinite; }
.ss-demo-pct-87 { animation: demoPct87 var(--demo-t) infinite; }
.ss-demo-pct-100 { color: #E4EDF3; animation: demoPct100 var(--demo-t) infinite; }
.ss-demo-line { display: block; height: 8px; border-radius: 4px; background: rgba(255, 255, 255, .16); margin: 7px 0; }
.ss-demo-line-1 { animation: demoLine1 var(--demo-t) infinite; }
.ss-demo-line-2 { animation: demoLine2 var(--demo-t) infinite; }
.ss-demo-line-3 { animation: demoLine3 var(--demo-t) infinite; }
.ss-demo-line-4 { animation: demoLine4 var(--demo-t) infinite; }
.ss-demo-line-5 { animation: demoLine5 var(--demo-t) infinite; }
.ss-demo-log-3 { animation: demoShow70 var(--demo-t) infinite; }
.ss-demo-log-4 { color: #DCE9F2; animation: demoShow76 var(--demo-t) infinite; }
.ss-demo-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.ss-demo-stat {
  background: var(--surface-soft); border: 1px solid var(--line); border-radius: 10px;
  padding: 10px 8px; text-align: center; animation: demoShow80 var(--demo-t) infinite;
}
.ss-demo-stat strong { display: block; font-size: 20px; line-height: 1.2; color: var(--primary); font-variant-numeric: tabular-nums; }
.ss-demo-stat span { display: block; margin-top: 2px; font-size: 12px; color: var(--desk-quiet); }
@media (prefers-reduced-motion: reduce) {
  .ss-demo-card, .ss-demo-chip, .ss-demo-chip-2, .ss-demo-chip-3,
  .ss-demo-log-1, .ss-demo-log-2, .ss-demo-log-3, .ss-demo-log-4, .ss-demo-bar span,
  .ss-demo-pct-12, .ss-demo-pct-38, .ss-demo-pct-64, .ss-demo-pct-87, .ss-demo-pct-100,
  .ss-demo-line-1, .ss-demo-line-2, .ss-demo-line-3, .ss-demo-line-4, .ss-demo-line-5,
  .ss-demo-stat { animation: none; }
  .ss-demo-chip { background: var(--primary); color: #FFFFFF; border-color: var(--primary); }
  .ss-demo-log-1, .ss-demo-log-2, .ss-demo-log-3, .ss-demo-log-4, .ss-demo-stat { opacity: 1; }
  .ss-demo-pct-12, .ss-demo-pct-38, .ss-demo-pct-64, .ss-demo-pct-87 { opacity: 0; }
  .ss-demo-pct-100 { opacity: 1; }
  .ss-demo-bar span { width: 100%; }
  .ss-demo-line-1, .ss-demo-line-2, .ss-demo-line-3, .ss-demo-line-4, .ss-demo-line-5 { width: 74%; }
}

/* Lower homepage sections as a tidy card grid: centred heading and lede,
   equal-height white cards with subtle borders on the band. */
.ss-home-head { text-align: center; max-width: 720px; margin: 0 auto 22px; }
.ss-home-head h2 { text-wrap: balance; }
.ss-home-head .ss-lede { margin-left: auto; margin-right: auto; margin-bottom: 0; }
.ss-home-cards {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 16px; align-items: stretch; list-style: none; padding: 0; margin: 0;
}
.ss-home-card {
  display: flex; flex-direction: column; gap: 8px;
  background: var(--surface); color: var(--desk-body);
  border: 1px solid var(--line); border-radius: 12px; padding: 20px;
}
.ss-home-card h3 {
  font-family: var(--font-display); font-size: 16px; font-weight: 600;
  color: var(--desk-body); margin: 0; text-wrap: balance;
}
.ss-home-card p { font-size: 14.5px; line-height: 1.6; color: var(--desk-quiet); margin: 0; text-wrap: pretty; }
.ss-home-card p:last-child { margin-bottom: 0; }
.ss-home-card a { color: var(--primary); text-underline-offset: 3px; }
.ss-home-card-prose { max-width: none; }
.ss-home-card-prose p { text-wrap: pretty; }
.ss-page-light .ss-doc th { color: var(--desk-quiet); background: #EAF1F6; }
.ss-page-light .ss-doc td { border-top-color: var(--line); }
.ss-page-light .ss-checked { color: var(--desk-quiet); }
.ss-page-light .ss-faq-list details { border-block-end-color: var(--line); }
.ss-page-light .ss-faq-list summary { color: var(--desk-body); }
.ss-page-light .ss-faq-a { color: var(--desk-quiet); }
.ss-page-light .ss-back-tool { color: var(--primary); }

/* Forms (contact) */
.ss-field { display: flex; flex-direction: column; gap: 6px; }
.ss-field label { font-size: 14px; font-weight: 600; color: var(--desk-body); }
.ss-field .ss-input, .ss-field textarea.ss-input {
  border: 1px solid var(--secondary-line); border-radius: var(--radius-control);
  background: var(--surface); color: var(--desk-body); font: inherit;
  padding: 11px 12px; min-height: 44px;
}
.ss-field textarea.ss-input { min-height: 132px; resize: vertical; }
.ss-field .ss-input:hover { border-color: var(--primary); }
.ss-field .ss-input:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
.ss-contact-status { font-size: 14px; min-height: 1.4em; }
.ss-contact-status.ok { color: var(--ok-ink); }
.ss-contact-status.bad { color: var(--bad-ink); }

/* Document pages (pricing, contact, legal) */
.ss-doc-head { padding: 34px 0 4px; }
.ss-doc-head h1 { font-family: var(--font-display); font-size: var(--text-display); font-weight: 600; letter-spacing: -0.3px; color: var(--desk-body); text-wrap: balance; }
.ss-doc-lede { padding-top: 14px; color: var(--desk-quiet); font-size: 16px; line-height: 1.6; max-width: 76ch; text-wrap: pretty; }

/* Pricing plans */
.ss-period { display: inline-flex; gap: 4px; background: var(--surface-alt); border: 1px solid var(--line); border-radius: 999px; padding: 4px; margin-top: 20px; }
.ss-period button { border: none; background: transparent; color: var(--desk-quiet); font-family: var(--font-text); font-weight: 600; font-size: 14px; padding: 0 18px; min-height: 40px; border-radius: 999px; cursor: pointer; transition: background-color .15s ease, color .15s ease; }
.ss-period button:hover { color: var(--desk-body); }
.ss-period button[aria-pressed="true"] { background: var(--primary); color: #FFFFFF; }
.ss-plans { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; padding-top: 18px; align-items: stretch; }
.ss-plan { display: flex; flex-direction: column; gap: 10px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 18px; }
.ss-plan.is-recommended { border: 2px solid var(--primary); padding: 17px; }
.ss-plan-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ss-plan-head h3 { font-size: 16px; font-weight: 700; color: var(--desk-body); }
.ss-plan-flag { background: var(--accent-soft); color: var(--accent-deep); border-radius: 999px; padding: 4px 10px; font-size: 12px; font-weight: 700; white-space: nowrap; }
.ss-plan-price { font-family: var(--font-display); font-size: 30px; font-weight: 600; letter-spacing: -0.4px; color: var(--primary); font-variant-numeric: tabular-nums; line-height: 1.1; }
.ss-plan-per { font-size: 13px; color: var(--desk-quiet); margin-top: 2px; }
.ss-plan-body { font-size: 14px; line-height: 1.55; color: var(--desk-quiet); flex: 1; text-wrap: pretty; }
.ss-plan-soon { font-size: 13px; line-height: 1.5; color: var(--desk-quiet); }
.ss-plan-soon b { color: var(--desk-body); }
.ss-plan .ss-primary { align-self: stretch; }

/* Contact form */
.ss-contact-form { display: flex; flex-direction: column; gap: 16px; max-width: 640px; padding-top: 18px; }
.ss-contact-form .ss-input { width: 100%; }

@media (max-width: 920px) {
  .ss-tool-body { grid-template-columns: 1fr; }
  .ss-footer-inner { grid-template-columns: 1fr 1fr; }
  .ss-plans { grid-template-columns: 1fr 1fr; }
}
@media (max-width: 700px) {
  .ss-wordmark-name { display: none; }
  .ss-header-row { gap: 6px; }
  .ss-nav { gap: 0; }
  .ss-nav a { padding: 9px 9px; font-size: 14px; }
  .ss-hero-head { padding-top: 22px; }
  .ss-tool-body { padding: 16px; gap: 18px; }
  .ss-convert-row { padding: 0 16px 16px; }
  .ss-drop { min-height: 200px; padding: 28px 14px; }
  .ss-section { padding: 30px 0; }
  .ss-closing-card { padding: 18px; }
  .ss-footer-inner { grid-template-columns: 1fr; gap: 20px; }
  .ss-plans { grid-template-columns: 1fr; }
}
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .ss-bar i, button, a, .ss-drop { transition: none; }
}
`;
