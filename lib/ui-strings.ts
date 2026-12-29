// The site's interface words, by key. Every word this site's own code writes
// for a visitor (tool labels, states, errors, the chrome's words) comes from
// here: pages pass uiStringsFor(config.language) into client tools as props,
// and a client component never imports lib/site-config directly.

const primary = {
  // chrome
  skipToContent: "Skip to content",
  navLabel: "Main",
  heroDisplay: "Bank statement converter — PDF to Excel or CSV",
  copyrightLine: "© {year} Bank Statement Converter",
  faqHeading: "Frequently asked questions",
  backToTool: "Choose file",

  // tool: region and choosing a file
  toolLabel: "Bank statement converter",
  dropLead: "Drop your bank statement PDF here,",
  dropOr: "or",
  chooseFile: "Choose file",
  dropHint: "Text-based PDFs convert on your device. Nothing is uploaded.",
  dropAria: "Bank statement PDF",
  chosenReady: "Ready to convert. Nothing is uploaded — parsing runs on your device.",
  remove: "Remove",
  trySample: "Try a sample statement",
  trySampleBusy: "Loading sample…",
  sampleNote: "This is the converter's own sample file, marked as an example — not your data.",
  resetLabel: "Convert another statement",

  // tool: the convert action
  convertEmpty: "Convert my statement",
  convertEmptySuffix: "add a statement PDF",
  convertReady: "Convert to spreadsheet",
  convertWorking: "Converting…",

  // tool: staged progress
  stageRead: "Reading pages",
  stageExtract: "Extracting rows",
  stageCheck: "Checking the running balance",
  stageReadCount: "Reading pages — {done} of {total}",
  stageExtractCount: "Extracting rows — {n} found",

  // tool: reconciliation strip
  pagesLabel: "Pages",
  txLabel: "Transactions",
  debitsLabel: "Total debits",
  creditsLabel: "Total credits",
  netLabel: "Net change",
  balancedSeal: "Balanced ✓",
  offSeal: "Off by {amount}",
  idleSeal: "No balance column",

  // tool: result table
  thDate: "Date",
  thDescription: "Description",
  thAmount: "Amount",
  tableCaption: "Transactions found in your statement. Edit any cell before you export.",
  rowDateAria: "Date of row {n}",
  rowDescriptionAria: "Description of row {n}",
  rowAmountAria: "Amount of row {n}",
  signNote: "{n} amounts carried no sign in the PDF and were read as debits — check them before you export.",
  rowSuspectAria: "Amount of row {n}: the PDF carried no sign here — check whether it is a debit",
  rowBreakAria: "Amount of row {n}: the printed balance stops matching here",
  rowBreakNote: "Row {n}'s printed balance does not match the amounts above it — fix the amount and the check re-runs.",
  resultAnnounce: "Conversion finished: {tx} transactions on {pages} pages.",

  // tool: exports and options
  downloadXlsx: "Download XLSX",
  downloadCsv: "Download CSV",
  exportHint: "The transaction list above is editable — fix any row and export again. The statement is parsed in your browser and never uploaded; export it as an XLSX table or a CSV file.",
  moreOptions: "More options",
  includeBalance: "Include the balance column in exports",
  csvDelimiter: "CSV delimiter",
  csvDelimiterComma: "Comma (Excel, most accounting software)",
  csvDelimiterSemicolon: "Semicolon (European locales)",
  csvDelimiterTab: "Tab",

  // tool: errors
  errNotPdf: "That file is not a PDF. Bank statements arrive as PDF files — choose the statement PDF and try again.",
  errTooLarge: "That file is over {limit}. Pick a smaller PDF or trim the pages you need.",
  errEncrypted: "This PDF is password-protected. Remove the password from the file, then convert it here.",
  errNoText: "This PDF has no text layer, so it is likely a scan. The browser tool needs selectable text to read transactions.",
  scannedLink: "See the plans for scanned statements",
  errTooManyPages: "This statement has {n} pages. The free browser tool converts files up to 100 pages a file — split the PDF, or see the plans for larger files.",
  plansLink: "See the plans for larger files",
  errParse: "No transaction rows were found in this PDF. Its layout may be one the parser does not support yet.",
  parseLink: "Tell us which bank and we will check it",
  errGeneric: "Something went wrong while reading this PDF. Try again.",
  genericLink: "Write to us if it keeps failing",
  fileSizeLimit: "50 MB",

  // pricing page
  billingLabel: "Billing period",
  billingMonthly: "Monthly",
  billingAnnual: "Yearly",
  planComingSoon: "Coming soon",
  planBuy: "Buy now",
  planRecommended: "Recommended",
  freePlanCta: "Convert a statement now",
  planAccountTitle: "Your plan",
  planAccountTier: "Current plan: {tier}",
  planAccountPages: "Cloud pages remaining: {pages}",
  planAccountScanned: "Scanned-page recognition",
  planAccountAi: "AI review pass",
  planPending: "Payment is still settling. This plan unlocks on this browser as soon as the payment provider confirms it — reload in a moment.",
  planFailed: "The checkout could not be started. Nothing was charged — please try again.",

  // contact form
  contactFormLabel: "Write to us",
  contactEmailLabel: "Your email",
  contactEmailHint: "Only used to reply to this message.",
  contactMessageLabel: "Your message",
  contactMessageHint: "Tell us the bank, roughly how many pages, and what came out wrong or missing.",
  contactSend: "Send message",
  contactSending: "Sending…",
  contactStored: "Stored — your message reached us. A reply goes to {email} within a few days.",
  contactFailed: "That did not go through. Check the fields and try again in a moment.",
} as const;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

const translations: Record<string, Partial<UiStrings>> = {};

export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own };
}

export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (whole: string, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : whole);
}

export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  const language_ = language || "en";
  try {
    return new Intl.NumberFormat(language_, options).format(value);
  } catch {
    return new Intl.NumberFormat("en", options).format(value);
  }
}

export function formatPrice(amount: number, currency: string, language: string): string {
  const language_ = language || "en";
  try {
    return new Intl.NumberFormat(language_, { style: "currency", currency }).format(amount);
  } catch {
    return new Intl.NumberFormat("en", { style: "currency", currency }).format(amount);
  }
}
