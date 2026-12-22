"use client";

import { usePathname } from "next/navigation";

import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor, formatMessage } from "@/lib/ui-strings";
import { SiteEvents } from "@/components/SiteEvents";

// The site's shared chrome: header (skip link, wordmark, nav) and footer
// (config.footerGroups + smallprint). Every page renders both. Words the
// chrome itself writes come from lib/ui-strings; the nav and footer groups
// come from config (passed by each page — a client component never imports
// lib/site-config). The site launches free-first: the chrome carries no
// sign-in control and no checkout control by design.

function routeKey(path: string | null | undefined): string {
  const value = (path ?? "/").split("?")[0];
  if (value.length > 1 && value.endsWith("/")) return value.slice(0, -1);
  return value || "/";
}

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const t = uiStringsFor(config.language);
  const pathname = usePathname();
  const here = routeKey(currentPath ?? pathname);
  return (
    <header className="ss-header">
      <a className="ss-skip" href="#main">{t.skipToContent}</a>
      <div className="ss-shell ss-header-row">
        <a className="ss-wordmark" href="/" aria-label={config.brandName}>
          {config.brandLogo ? (
            <img className="brand-logo" src={config.brandLogo} width={28} height={28} alt="" />
          ) : null}
          <span className="ss-wordmark-name">{config.brandName}</span>
        </a>
        <nav className="ss-nav" aria-label={t.navLabel} style={{ flexWrap: "wrap", minWidth: 0 }}>
          {config.nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              aria-current={routeKey(item.href) === here ? "page" : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>
      <SiteEvents />
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  const groups = config.footerGroups ?? [];
  return (
    <footer className="ss-footer">
      <div className="ss-shell ss-footer-inner">
        <div>
          <a className="ss-footer-brand" href="/">
            {config.brandLogo ? (
              <img className="brand-logo" src={config.brandLogo} width={24} height={24} alt="" />
            ) : null}
            <span>{config.brandName}</span>
          </a>
          {config.footerNote ? <p className="ss-footer-note">{config.footerNote}</p> : null}
        </div>
        {groups.map((group) => (
          <nav className="ss-footer-group" key={group.title} aria-label={group.title}>
            <h2>{group.title}</h2>
            {group.links.map((link) => (
              <a key={link.href} href={link.href}>{link.label}</a>
            ))}
          </nav>
        ))}
      </div>
      <div className="ss-shell ss-footer-small">
        <span>{formatMessage(t.copyrightLine, { year: new Date().getFullYear() })}</span>
      </div>
    </footer>
  );
}
