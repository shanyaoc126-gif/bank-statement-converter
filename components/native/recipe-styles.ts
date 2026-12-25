// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
//
// Design direction: light warm ledger. A near-white warm ground carries the
// pages; every panel, card, band and terminal is a white or very light warm
// surface; text is a warm dark gray-brown; amber stays the single accent
// (reconciliation seal, progress, focus rings) with dark warm ink on it. The
// primary button is the deep navy solid - never gold, never opacity-faded.
export const recipeStyles: string = `
:root {
  --background: #FDFBF7;
  --background-deep: #F5EFE3;
  --band: #FAF6EE;
  --surface: #FFFFFF;
  --surface-alt: #FAF6EE;
  --surface-soft: #F7F2E8;
  --text: #3A322B;
  --text-inverse: #3A322B;
  --text-muted: #6E6257;
  --desk-body: #3A322B;
  --desk-quiet: #6E6257;
  --muted: #6E6257;
  --line: #EFE7DC;
  --line-strong: #C6B79E;
  --on-navy-muted: #6E6257;
  --on-navy-soft: #6E6257;
  --navy-line: #EFE7DC;
  --accent: #E8A93C;
  --on-accent: #3A2A0E;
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
  --secondary-ink: #3A322B;
  --secondary-soft: #FAF6EE;
  --secondary-line: #C6B79E;
  --link-on-navy: #8A4B0F;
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
/* Doc heads and the back-tool row sit straight on main: put their content on
   the same edge the nested shells' (1120 + 2×20) content edge gives — 60px in
   from the feature line on desktop, the shell's own 20px on small screens. The
   back-tool row adds no indent of its own, so it lines up with every block. */
main > .ss-shell.ss-doc-head,
main > .ss-shell.ss-back-tool {
  padding-left: max(20px, calc((100% - 1080px) / 2));
  padding-right: max(20px, calc((100% - 1080px) / 2));
}
/* The row's links are buttons: their 22px padding plus the 1px border would set
   their text 23px inside the edge every other block uses, so pull the row out
   by exactly that. */
main > .ss-shell.ss-back-tool > .ss-cta-row { margin-left: -23px; }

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
.ss-nav a:hover { color: var(--desk-body); background: rgba(58,50,43,.06); }
.ss-nav a[aria-current="page"] { color: var(--desk-body); background: rgba(58,50,43,.09); }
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
.ss-footer-group h2 { font-size: 13px; font-weight: 600; color: var(--desk-quiet); margin-bottom: 10px; font-family: var(--font-text); }
.ss-footer-group a { display: block; color: var(--on-navy-muted); text-decoration: none; font-size: 14.5px; padding: 5px 0; }
.ss-footer-group a:hover { color: var(--text-inverse); text-decoration: underline; }
.ss-footer-small { display: flex; flex-wrap: wrap; gap: 8px 22px; justify-content: space-between; padding-top: 18px; padding-bottom: 24px; color: var(--on-navy-soft); font-size: 13px; }

/* Hero */
.ss-hero-head { padding-top: 30px; padding-bottom: 16px; padding-left: 0; padding-right: 0; }
.ss-hero .ss-hero-kicker { font-size: 14.5px; font-weight: 500; color: var(--on-navy-soft); }
.ss-hero .ss-hero-display {
  font-family: var(--font-display); font-size: var(--text-display);
  line-height: 1.14; font-weight: 600; letter-spacing: -0.4px;
  color: var(--text-inverse); text-wrap: balance;
}
.ss-hero > .ss-shell.ss-hero-intro { padding-top: var(--ss-section); text-align: center; }
main > .ss-section.ss-closing { padding-top: var(--ss-section); }
.ss-hero-intro p { max-width: 74ch; margin: 0 auto; color: var(--on-navy-muted); font-size: 15.5px; text-wrap: pretty; }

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
button.ss-secondary:active { background: #F0E9DB; }
.ss-quiet {
  background: none; border: none; color: var(--primary);
  font-family: var(--font-text); font-size: 14px; font-weight: 600;
  text-decoration: underline; text-underline-offset: 3px;
  padding: 10px 6px; cursor: pointer; border-radius: 6px;
}
.ss-quiet:hover { color: var(--primary-hover); }
.ss-quiet:disabled { color: #A99C87; cursor: not-allowed; text-decoration: none; }
.ss-sample-btn { align-self: center; }

/* Tool card */
/* One card with a visible edge (390px post-launch finding): the warm line
   token alone vanished against the #FDFBF7 ground, so the card carries the
   stronger line plus a soft shadow; the demo card keeps its matched rhythm. */
.ss-tool { container-type: inline-size; background: var(--surface); color: var(--desk-body); border: 1px solid var(--line-strong); border-radius: var(--radius); box-shadow: 0 1px 2px rgba(58, 50, 43, .05), 0 10px 30px rgba(58, 50, 43, .08); }
.ss-tool-body { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 24px; padding: 24px; align-items: start; }
.ss-tool-body.is-landing { grid-template-columns: minmax(0, 1fr); }
.ss-tool-body.is-landing .ss-drop { align-self: center; width: min(100%, 460px); }
.ss-tool-part { display: flex; flex-direction: column; gap: 12px; min-width: 0; max-width: 100%; }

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
/* With a file chosen the zone becomes a compact file card. Its contents may
   wrap inside the card, never outside it; the two file actions stay together. */
.ss-drop.has-file {
  display: flex; flex-direction: row; flex-wrap: wrap; align-items: center;
  justify-content: center; gap: 12px; text-align: left;
  width: 100%; min-width: 0; max-width: 100%;
  min-block-size: 0; padding: 16px 18px;
}
.ss-drop.has-file .ss-chosen { flex: 1 1 0; }
.ss-drop-lead { font-size: 16px; font-weight: 600; color: var(--desk-body); }
.ss-drop-or { font-size: 15px; color: var(--desk-quiet); }
/* Landing face: a plain block would leave the "Choose file" control and hint
   left-aligned inside the centred zone; centre everything in the face. */
.ss-drop-face {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 10px; text-align: center;
}
.ss-choose-look { text-align: center; }
.ss-drop-arrow { color: #A99C87; }
.ss-file-hint { font-size: 13.5px; line-height: 1.5; color: var(--desk-quiet); max-width: 36ch; }
.ss-file-input { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }

/* Chosen file chip */
.ss-chosen {
  display: flex; flex-wrap: wrap; align-items: center; gap: 12px;
  width: 100%; min-width: 0; max-width: 100%;
  background: var(--surface-alt); border: 1px solid var(--line); border-radius: 12px; padding: 13px 14px;
}
.ss-chosen-icon { color: var(--primary); flex: none; }
.ss-chosen-text { min-width: 0; min-inline-size: 0; flex: 1 1 10rem; }
.ss-chosen-name {
  font-weight: 600; font-size: 14.5px;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  overflow-wrap: normal; word-break: normal;
}
.ss-chosen-meta { color: var(--desk-quiet); font-size: 13px; margin-top: 2px; }
.ss-chosen-actions { display: flex; flex-flow: row nowrap; align-items: center; gap: 10px; flex: none; white-space: nowrap; }
.ss-chosen-actions .ss-quiet { margin-left: 0; flex: none; white-space: nowrap; }

/* Progress */
.ss-progress { display: flex; flex-direction: column; gap: 10px; padding-top: 6px; }
.ss-stage { font-size: 14.5px; font-weight: 600; color: var(--primary); }
.ss-bar { height: 8px; background: #F0E9DB; border-radius: 999px; overflow: hidden; }
.ss-bar i { display: block; height: 100%; width: 0%; background: var(--primary); border-radius: 999px; transition: width .25s ease; }
.ss-steps { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 7px; font-size: 13.5px; color: var(--desk-quiet); }
.ss-steps li { display: flex; align-items: baseline; gap: 8px; }
.ss-steps li::before { content: "\\25CB"; font-size: 11px; color: #A99C87; }
.ss-steps li.done { color: var(--desk-body); }
.ss-steps li.done::before { content: "\\2713"; color: var(--primary); font-weight: 700; font-size: 12px; }

/* Result */
.ss-result { display: flex; flex-direction: column; gap: 12px; min-width: 0; max-width: 100%; }
.ss-recon { display: flex; flex-wrap: wrap; gap: 8px; min-width: 0; max-width: 100%; }
.ss-recon > div { background: #F7F2E8; border-radius: 9px; padding: 8px 12px 9px; }
.ss-recon span { display: block; font-size: 12px; color: var(--muted); line-height: 1.3; }
.ss-recon b { display: block; font-size: 14.5px; color: var(--desk-body); font-variant-numeric: tabular-nums; margin-top: 2px; }
.ss-seal {
  align-self: center; background: var(--accent); color: var(--on-accent);
  border-radius: 999px; padding: 9px 14px; font-size: 13.5px; font-weight: 700; white-space: nowrap;
}
.ss-seal.is-off { background: #F6DAD3; color: #7E2716; }
.ss-seal.is-idle { background: #F0E9DB; color: var(--desk-quiet); }

/* Result table */
.ss-tablewrap { overflow: auto; max-height: 240px; min-width: 0; max-width: 100%; overscroll-behavior-inline: contain; background: var(--surface-soft); border-radius: 10px; -webkit-overflow-scrolling: touch; }
table.ss-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 14px; }
.ss-table th {
  position: sticky; top: 0; z-index: 1; background: #F5EFE4; color: var(--desk-quiet);
  font-size: 12.5px; font-weight: 600; text-align: left; padding: 8px 10px;
}
.ss-table th.num { text-align: right; }
.ss-table td { border-top: 1px solid var(--line); padding: 1px 4px; vertical-align: top; }
.ss-table tr.is-suspect { background: #FBF3E1; }
.ss-table tr.is-suspect .ss-cell:hover { background: #F3E8CD; }
.ss-table tr.is-break { background: #F9E7E2; }
.ss-table tr.is-break .ss-cell:hover { background: #F2DCD4; }
.ss-break-note { color: #7E2716; }
.ss-cell {
  width: 100%; min-width: 0; border: none; background: transparent; color: var(--desk-body);
  font: inherit; padding: 6px; border-radius: 6px;
}
.ss-cell:hover { background: #F7F0E2; }
.ss-cell:focus-visible { outline: 2px solid var(--primary); outline-offset: -2px; background: #FFFFFF; }
.ss-cell.num { text-align: right; font-variant-numeric: tabular-nums; }
td.is-debit .ss-cell { color: var(--bad); }
td.is-credit .ss-cell { color: var(--ok-ink); }

/* Exports and more options */
.ss-exports { display: flex; flex-wrap: wrap; gap: 10px; min-width: 0; max-width: 100%; }
.ss-export-hint { font-size: 13px; line-height: 1.5; color: var(--desk-quiet); }
.ss-tool-more { margin-top: 2px; align-self: center; text-align: center; }
.ss-tool-more summary { cursor: pointer; color: var(--primary); font-size: 14px; font-weight: 600; padding: 9px 2px; border-radius: 6px; text-align: center; }
.ss-tool-more .ss-more-row { text-align: left; }
.ss-tool-more summary:hover { color: var(--primary-hover); }
.ss-more-row { display: flex; align-items: center; gap: 10px; padding: 2px 2px 10px; font-size: 14px; color: var(--desk-body); }
.ss-more-row input[type="checkbox"] { width: 18px; height: 18px; accent-color: var(--primary); }
.ss-more-row .ss-more-label { font-weight: 600; white-space: nowrap; }
.ss-more-row select { font: inherit; color: var(--desk-body); background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 6px 10px; }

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

/* Sections below the tool: spacing comes from the kit's one token
   (frame.css .ss-section { padding-block: var(--ss-section) }); no override. */
/* Homepage sections sit on the hero's own 1120 measure and edges (x=160 at
   1440): the nested shell keeps its 1120 cap, centred like the hero split
   above it, so every section's column 2 lands on the hero demo card's line
   (post-launch finding: the who-for text column sat 27px left of it). */
/* One left edge for every section (x=120 at 1440, post-launch finding: two
   sections sat 40px right of the other six). */
.ss-hero ~ .ss-section > .ss-shell {
  max-width: min(1120px, 100% - 2 * var(--ss-gutter, 24px));
  margin-left: max(var(--ss-gutter, 24px), calc((100% - var(--ss-feature, 1200px)) / 2));
  margin-right: 0;
}
.ss-section.ss-band { background: var(--band); }
.ss-section h2 {
  font-family: var(--font-display); font-size: 23px; line-height: 1.25;
  font-weight: 600; letter-spacing: -0.2px; color: var(--text-inverse);
  margin-bottom: 10px; text-wrap: balance;
}
.ss-lede { max-width: 58ch; color: var(--on-navy-muted); margin-bottom: 18px; }
.ss-lede p { margin-bottom: 10px; }
.ss-prose { max-width: 58ch; color: var(--on-navy-muted); }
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
  width: 27px; height: 27px; border-radius: 999px; background: var(--primary); color: #FFFFFF;
  font-size: 13.5px; font-weight: 700; margin-bottom: 9px;
}
.ss-steps-flow h3 { font-family: var(--font-display); font-size: 16px; font-weight: 600; color: var(--text-inverse); margin-bottom: 6px; }
.ss-steps-flow p { font-size: 15px; line-height: 1.6; color: var(--on-navy-muted); }

/* Document tables */
.ss-scroll { overflow-x: auto; }
.ss-doc-caption { font-size: 14px; font-weight: 600; color: var(--desk-quiet); margin-bottom: 8px; }
table.ss-doc { width: 100%; border-collapse: collapse; font-size: 14.5px; color: var(--on-navy-muted); }
.ss-doc th { text-align: left; font-size: 13px; font-weight: 600; color: var(--desk-quiet); background: #F5EFE4; padding: 9px 12px; white-space: nowrap; }
.ss-doc td { border-top: 1px solid var(--navy-line); padding: 9px 12px; vertical-align: top; }
.ss-checked { margin-top: 8px; font-size: 13px; color: var(--on-navy-soft); }

/* Closing card and CTAs */
.ss-closing-card { background: var(--surface); color: var(--desk-body); border-radius: var(--radius); --closing-pad: 26px; padding: var(--closing-pad); }
.ss-closing-card h2 { color: var(--desk-body); }
.ss-closing-card .ss-lede, .ss-closing-card .ss-prose { color: var(--desk-quiet); }
.ss-closing-card .ss-cols h3, .ss-closing-card .ss-steps-flow h3 { color: var(--desk-body); }
.ss-closing-card .ss-cols p, .ss-closing-card .ss-steps-flow p { color: var(--desk-quiet); }
.ss-closing-card a { color: var(--primary); }
.ss-closing-card .ss-doc-caption { color: var(--desk-body); }
.ss-closing-card .ss-checked { color: var(--desk-quiet); }
.ss-cta-row { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 20px; }
.ss-closing-card .ss-cta-row,
main > .ss-section.ss-closing .ss-closing-card > h2,
main > .ss-section.ss-closing .ss-closing-card > .ss-lede,
main > .ss-section.ss-closing .ss-closing-card > .ss-prose,
main > .ss-section.ss-closing .ss-closing-card > .ss-cols { margin-left: calc(-1 * var(--closing-pad, 26px)); }
a.ss-cta {
  display: inline-flex; align-items: center; justify-content: center;
  min-height: 48px; padding: 0 22px; border-radius: var(--radius-control);
  background: var(--primary); border: 1px solid var(--primary); color: #FFFFFF;
  font-size: 15px; font-weight: 600; text-decoration: none;
  transition: background-color .15s ease;
}
a.ss-cta:hover { background: var(--primary-hover); }
a.ss-cta:active { background: var(--primary-active); }
a.ss-cta-ghost { background: transparent; border: 1px solid var(--secondary-line); color: var(--text-inverse); }
a.ss-cta-ghost:hover { background: var(--surface-alt); border-color: var(--primary); }
.ss-closing-card a.ss-cta-ghost { border-color: var(--secondary-line); color: var(--primary); }
.ss-closing-card a.ss-cta-ghost:hover { background: var(--secondary-soft); border-color: var(--primary); }
/* Ghost CTAs sit inside a light page too (contact, legal docs): dark ink and
   a navy edge there, light ink only on the navy ground. */
.ss-page-light a.ss-cta-ghost { border-color: var(--primary); color: var(--primary); }
.ss-page-light a.ss-cta-ghost:hover { background: var(--secondary-soft); border-color: var(--primary-hover); color: var(--primary-hover); }

/* FAQ — no hairlines (taste: lines are only for real tables and form fields);
   rows separate by space and the +/− marker alone. The frame kit still draws
   the +/− marker and row padding; this drops its rules and sets type/colour. */
.ss-faq-list { display: flex; flex-direction: column; }
.ss-faq { border-block-start: 0; }
.ss-faq-list details, .ss-faq-item { border-block-start: 0; border-block-end: 0; }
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
.ss-hero-tool, .ss-hero-demo { min-width: 0; min-height: 0; }
.ss-hero-demo { display: flex; }
.ss-hero-demo > * { flex: 1 1 auto; min-width: 0; }
@media (max-width: 960px) {
  .ss-hero-split { grid-template-columns: minmax(0, 1fr); }
}

/* The demo card: a white card matching the tool card exactly (same radius,
   border and padding rhythm), same grid row, stretched to the full row height
   so their top and bottom edges line up (orq_rlv2t4810c). Inside, an upload
   scene cross-fades straight to the finished result (orq_rn414cq17z,
   orq_rw7k699u6n); pure CSS on one shared timeline (--demo-t), no video, no JS. */
.ss-demo { display: flex; width: 100%; height: 100%; }
.ss-demo-card {
  display: flex; flex-direction: column; gap: 16px; width: 100%; height: 100%; min-height: 0;
  background: var(--surface); color: var(--desk-body);
  border: 1px solid var(--line-strong); border-radius: var(--radius); padding: 24px;
  box-shadow: 0 1px 2px rgba(58, 50, 43, .05), 0 10px 30px rgba(58, 50, 43, .08);
}
.ss-demo-stage { display: grid; flex: 1 1 auto; min-height: 0; }
.ss-demo-scene { grid-area: 1 / 1; min-width: 0; min-height: 0; }
/* The upload scene sits above the result scene (both share grid-area 1/1);
   without stacking the invisible result table's td hit-tests over the
   "Sample Statement.pdf" line (post-launch finding 5). */
.ss-demo-scene-upload {
  position: relative; z-index: 2;
  display: flex; flex-direction: column; justify-content: center; gap: 12px;
  border: 1.5px dashed var(--line-strong); border-radius: 12px;
  background: var(--surface-alt); padding: 16px;
  animation: demoSceneUpload var(--demo-t) infinite;
}
.ss-demo-pdf {
  background: var(--surface); border: 1px solid var(--line); border-radius: 10px;
  padding: 12px 14px; box-shadow: var(--shadow-soft);
  animation: demoPdfIn var(--demo-t) infinite;
}
.ss-demo-pdf-head { display: flex; flex-direction: column; gap: 2px; padding-bottom: 8px; margin-bottom: 10px; }
.ss-demo-pdf-bank { font-family: var(--font-display); font-size: 14px; font-weight: 700; color: var(--desk-body); }
.ss-demo-pdf-file { font-size: 13px; color: var(--desk-quiet); }
.ss-demo-pdf-row { display: flex; justify-content: space-between; gap: 10px; font-size: 13px; color: var(--desk-body); padding: 5px 0; }
.ss-demo-pdf-row span:first-child { color: var(--desk-quiet); }
.ss-demo-upbar { height: 7px; border-radius: 999px; background: #F0E9DB; overflow: hidden; }
.ss-demo-upbar span { display: block; height: 100%; width: 0; background: var(--accent); border-radius: 999px; animation: demoUpBar var(--demo-t) infinite; }
.ss-demo-scene-result { display: flex; flex-direction: column; gap: 10px; animation: demoSceneResult var(--demo-t) infinite; }
.ss-demo-scene-csv { display: flex; flex-direction: column; gap: 10px; animation: demoSceneCsv var(--demo-t) infinite; }
.ss-demo-export { align-self: flex-start; background: var(--ok-soft); color: var(--ok-ink); border-radius: 999px; padding: 6px 12px; font-size: 13px; font-weight: 700; }
.ss-demo-csv {
  flex: 1 1 auto; min-width: 0; max-width: 100%; margin: 0; padding: 14px;
  overflow: auto; border: 1px solid var(--line); border-radius: 10px; background: var(--surface-alt);
  color: var(--desk-body); font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 12px; line-height: 1.9; white-space: pre; tab-size: 2;
}
.ss-demo-table { width: 100%; border-collapse: collapse; }
.ss-demo-table th { text-align: left; font-size: 13px; font-weight: 700; color: var(--desk-quiet); background: #F5EFE4; padding: 7px 9px; }
.ss-demo-table th:last-child, .ss-demo-table td:last-child { text-align: right; }
.ss-demo-table td { border-top: 1px solid var(--line); padding: 6px 9px; font-size: 13px; color: var(--desk-body); font-variant-numeric: tabular-nums; }
.ss-demo-table td.neg { color: var(--bad); }
.ss-demo-table td.pos { color: var(--ok-ink); font-weight: 600; }
.ss-demo-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; animation: demoSceneStats var(--demo-t) infinite; }
.ss-demo-stat {
  background: var(--surface-alt); border: 1px solid var(--line); border-radius: 10px;
  padding: 10px 8px; text-align: center;
}
.ss-demo-stat strong { display: block; font-size: 20px; line-height: 1.2; color: var(--primary); font-variant-numeric: tabular-nums; }
.ss-demo-stat span { display: block; margin-top: 2px; font-size: 12px; color: var(--desk-quiet); }
@media (prefers-reduced-motion: reduce) {
  .ss-demo-scene-upload, .ss-demo-scene-result, .ss-demo-scene-csv, .ss-demo-pdf, .ss-demo-upbar span, .ss-demo-stats { animation: none; }
  .ss-demo-scene-upload, .ss-demo-scene-result { opacity: 0; }
  .ss-demo-scene-csv, .ss-demo-stats { opacity: 1; }
  .ss-demo-upbar span { width: 100%; }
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

/* Lower homepage sections as alternating two-column rows (owner reference):
   heading + lead on one side, a bordered supporting panel (numbered steps or
   checklist rows) on the other; white ground, left-aligned headings, compact
   bordered rows. Reuses the page's existing copy and layout tokens. */
.ss-split { background: var(--surface); padding-block: var(--ss-section); }
.ss-split-row {
  /* The hero split's own tracks (58fr/42fr, 24px gap), so a section's
     column 2 starts on the same line as the demo card above it. */
  display: grid; grid-template-columns: minmax(0, 58fr) minmax(0, 42fr);
  gap: 20px 24px; align-items: center;
}
/* Flip swaps only the children (panel onto the hero's wide track, text onto
   the demo card's track); the tracks themselves stay one shared grid. */
.ss-split-row.ss-split-flip .ss-split-text { order: 2; }
.ss-split-row.ss-split-flip .ss-split-panel { order: 1; }
.ss-split-text h2 {
  font-size: 24px; line-height: 1.3; color: var(--desk-body);
  margin-bottom: 12px; text-align: left;
}
.ss-split-lead { color: var(--desk-quiet); }
.ss-split-lead p { margin-bottom: 10px; }
.ss-split-lead p:last-child { margin-bottom: 0; }
.ss-split-panel { border: 1px solid var(--line); border-radius: 12px; background: var(--surface); padding: 6px 22px; }
.ss-split-list { list-style: none; margin: 0; padding: 0; counter-reset: ss-split-step; }
.ss-split-steps li { counter-increment: ss-split-step; }
.ss-split-list li { border-top: 1px solid var(--line); padding: 14px 0 13px; }
.ss-split-list li:first-child { border-top: none; }
.ss-split-list h3 {
  display: flex; align-items: baseline; gap: 10px;
  font-family: var(--font-display); font-size: 15.5px; font-weight: 600;
  color: var(--desk-body); margin: 0 0 4px; text-wrap: balance;
}
.ss-split-list h3::before {
  content: counter(ss-split-step); flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  width: 24px; height: 24px; border-radius: 999px;
  border: 1px solid var(--line-strong); color: var(--primary);
  font-family: var(--font-text); font-size: 12.5px; font-weight: 600;
  transform: translateY(2px);
}
.ss-split-check h3::before { content: "\\2713"; border-color: var(--line-strong); color: var(--primary); }
.ss-split-list p { margin: 0; font-size: 14.5px; line-height: 1.6; color: var(--desk-quiet); text-wrap: pretty; }
.ss-split-panel .ss-prose, .ss-split-panel .ss-home-card-prose { max-width: none; }

@media (max-width: 960px) {
  .ss-split-row, .ss-split-row.ss-split-flip { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  .ss-split-row.ss-split-flip .ss-split-text { order: 0; }
  .ss-split-row.ss-split-flip .ss-split-panel { order: 1; }
}
.ss-page-light .ss-doc th { color: var(--desk-quiet); background: #F5EFE4; }
.ss-page-light .ss-doc td { border-top-color: var(--line); }
.ss-page-light .ss-checked { color: var(--desk-quiet); }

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
.ss-doc-meta, .ss-updated { margin-top: 6px; color: var(--desk-quiet); font-size: 14px; }
.ss-toc { margin-top: 22px; padding: 14px 18px; background: #F5EFE4; border-radius: var(--radius); max-width: 62ch; }
.ss-toc-title { margin: 0 0 6px; font-size: 13px; font-weight: 600; color: var(--desk-quiet); text-transform: uppercase; letter-spacing: .04em; }
.ss-toc ol { margin: 0; padding: 0; list-style: none; display: grid; gap: 4px; }
.ss-toc a { color: var(--primary); font-size: 14.5px; text-underline-offset: 3px; }
.ss-section[id], .ss-section :is(h2, h3)[id] { scroll-margin-top: 24px; }
.ss-doc-head h1 { font-family: var(--font-display); font-size: var(--text-display); font-weight: 600; letter-spacing: -0.3px; color: var(--desk-body); text-wrap: balance; }
.ss-doc-lede { padding-top: 14px; color: var(--desk-quiet); font-size: 16px; line-height: 1.6; max-width: 62ch; text-wrap: pretty; }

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
.ss-plan-flag { background: var(--accent-soft); color: var(--accent-deep); border-radius: 999px; padding: 4px 10px; font-size: 13px; font-weight: 700; white-space: nowrap; }
.ss-plan-price { font-family: var(--font-display); font-size: 30px; font-weight: 600; letter-spacing: -0.4px; color: var(--primary); font-variant-numeric: tabular-nums; line-height: 1.1; }
.ss-plan-per { font-size: 13px; color: var(--desk-quiet); margin-top: 2px; }
.ss-plan-body { font-size: 14px; line-height: 1.55; color: var(--desk-quiet); flex: 1; text-wrap: pretty; }
.ss-plan-soon { font-size: 13px; line-height: 1.5; color: var(--desk-quiet); }
.ss-plan-soon b { color: var(--desk-body); }
.ss-plan .ss-primary { align-self: stretch; }
.ss-plan-account { margin-top: 18px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 18px; max-width: 640px; }
.ss-plan-account h3 { font-size: 16px; font-weight: 700; color: var(--desk-body); margin-bottom: 8px; }
.ss-plan-account ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; font-size: 14.5px; line-height: 1.5; color: var(--desk-body); }
.ss-plan-note { margin-top: 18px; font-size: 14px; line-height: 1.55; color: var(--desk-quiet); max-width: 62ch; }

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
  .ss-header-row { gap: 6px; flex-wrap: wrap; padding-top: 10px; padding-bottom: 10px; }
  .ss-nav { gap: 14px; flex-wrap: wrap; min-inline-size: 0; }
  .ss-header-row:has(> .ss-nav) { flex-wrap: wrap; }
  .ss-header-row > .ss-nav { flex-wrap: wrap; min-inline-size: 0; }
  .ss-tool-more select { max-inline-size: 100%; }
  .ss-nav a { padding: 9px 9px; font-size: 14px; }
  .ss-hero-head { padding-top: 22px; }
  .ss-tool-body { padding: 16px; gap: 18px; }
  .ss-convert-row { padding: 0 16px 16px; }
  .ss-drop { min-height: 200px; padding: 28px 14px; }
  .ss-closing-card { --closing-pad: 18px; padding: 18px; }
  .ss-footer-inner { grid-template-columns: 1fr; gap: 20px; }
  .ss-plans { grid-template-columns: 1fr; }
}
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .ss-bar i, button, a, .ss-drop { transition: none; }
}
`;
