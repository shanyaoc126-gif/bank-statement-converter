// lib/shipsite-funnel.js is platform-owned: the platform build writes it fresh
// every time from shared/selling-funnel.ts FUNNEL_RUNTIME_SOURCE. Local, check
// and deploy builds still need the module on disk before next build compiles
// the events kit (components/SiteEvents.tsx and lib/shipsite-events.ts import
// it), so this prebuild step materializes the runtime from its declared
// contract (lib/shipsite-funnel.d.ts) when the platform has not written it
// yet. A platform copy already in the tree is kept as it is.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const target = join(root, "lib", "shipsite-funnel.js");

if (existsSync(target)) {
  const current = readFileSync(target, "utf8");
  if (current.includes("installShipsiteFunnel")) {
    console.log("shipsite-funnel: runtime already present, kept as it is");
    process.exit(0);
  }
}

const source = `// The selling funnel's one delegate. Reports paywall_shown and cta_click from
// the data-shipsite-paywall / data-shipsite-cta marks; the first install on a
// page wins. (Materialized from the contract in lib/shipsite-funnel.d.ts.)
export const eventAliases = {};

export function installShipsiteFunnel(track, mayReport = () => true) {
  if (typeof window === "undefined") return null;
  if (window.__shipsiteFunnelInstalled) return window.__shipsiteFunnelInstalled;
  const installed = { installed: true };
  window.__shipsiteFunnelInstalled = installed;
  const seen = new WeakSet();
  const reportShown = (el) => {
    if (seen.has(el)) return;
    seen.add(el);
    if (!mayReport()) return;
    const props = { moment: el.getAttribute("data-shipsite-paywall") || "" };
    const offer = el.getAttribute("data-shipsite-offer");
    if (offer) props.offer = offer;
    const variant = el.getAttribute("data-variant");
    if (variant) props.variant = variant;
    track("paywall_shown", props);
  };
  const scan = () => {
    for (const el of document.querySelectorAll("[data-shipsite-paywall]")) reportShown(el);
  };
  scan();
  new MutationObserver(scan).observe(document.documentElement, { subtree: true, childList: true });
  document.addEventListener(
    "click",
    (event) => {
      const target = event.target instanceof Element ? event.target.closest("[data-shipsite-cta]") : null;
      if (!target || !mayReport()) return;
      const props = { moment: target.getAttribute("data-shipsite-moment") || "" };
      const offer = target.getAttribute("data-shipsite-offer");
      const product = target.getAttribute("data-product");
      if (offer) props.offer = offer;
      if (product) props.product = product;
      track("cta_click", props);
    },
    true,
  );
  return installed;
}
`;

writeFileSync(target, source);
console.log("shipsite-funnel: runtime materialized from its declared contract");
