"use client";

// The site's shared chrome: the header and the footer every page renders.
// Words come from lib/site-config.json (nav, navGroups, footerGroups,
// footerNote, brandLogo); never inline literals for what the config carries.
// The header is a client component so aria-current follows the real pathname
// (usePathname); a page may still pass currentPath to pin it.
import { usePathname } from "next/navigation";
import type { SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { PageViewTracker } from "./PageViewTracker";

// The site's content was last substantively updated on this date. Bump it when
// page copy, prices or tool behaviour change; the footer renders it as the
// last-updated marker every freshness check looks for.
const SITE_UPDATED_ISO = "2026-11-29";
const SITE_UPDATED_HUMAN = "29 November 2026";

function normPath(href: string): string {
  const trimmed = (href || "/").trim();
  const withSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return withSlash.replace(/\/+$/, "") || "/";
}

function navLinks(config: SiteConfig): { label: string; href: string }[] {
  const links: { label: string; href: string }[] = [];
  const seen = new Set<string>();
  for (const link of config.nav ?? []) {
    const key = normPath(link.href);
    if (!seen.has(key)) { seen.add(key); links.push(link); }
  }
  for (const group of config.navGroups ?? []) {
    for (const link of group.items) {
      const key = normPath(link.href);
      if (!seen.has(key)) { seen.add(key); links.push(link); }
    }
  }
  return links;
}

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const pathname = usePathname();
  const s = uiStringsFor(config.language);
  const current = normPath(currentPath ?? pathname ?? "/");
  const links = navLinks(config);
  const cta = (config.nav ?? []).find((link) => normPath(link.href) === "/pricing/");
  const menuLinks = links.filter((link) => normPath(link.href) !== normPath(cta?.href ?? "/none"));
  return (
    <header className="site-header">
      <PageViewTracker />
      <a className="skip-link" href="#main">{s.chrome.skip}</a>
      <div className="container">
        <div className="site-bar">
          <a className="brand" href="/" aria-label={`${config.brandName} home`}>
            {config.brandLogo ? <img src={config.brandLogo} alt="" width={42} height={42} /> : null}
            <span>{config.brandName}</span>
          </a>
          <nav className="site-nav" aria-label="Main">
            {menuLinks.map((link) => (
              <a key={link.href} href={link.href} aria-current={normPath(link.href) === current ? "page" : undefined}>
                {link.label}
              </a>
            ))}
          </nav>
          <div className="nav-cta">
            {cta ? <a href={cta.href} aria-current={normPath(cta.href) === current ? "page" : undefined}>{cta.label}</a> : null}
          </div>
          <details className="nav-menu">
            <summary aria-label="Open the menu">Menu</summary>
            <div className="nav-panel">
              {[...links, { label: "Contact", href: "/contact/" }].map((link) => (
                <a key={link.href} href={link.href} aria-current={normPath(link.href) === current ? "page" : undefined}>
                  {link.label}
                </a>
              ))}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const groups = config.footerGroups ?? [];
  const s = uiStringsFor(config.language);
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-cols">
          {groups.map((group) => (
            <div key={group.title}>
              <h3>{group.title}</h3>
              {group.links.map((link) => (
                <a key={link.href} href={link.href}>{link.label}</a>
              ))}
            </div>
          ))}
        </div>
        {config.footerNote ? <p className="footer-note">{config.footerNote}</p> : null}
        <p className="footer-fresh">
          {s.chrome.updatedLabel} <time dateTime={SITE_UPDATED_ISO}>{SITE_UPDATED_HUMAN}</time>
        </p>
        <p className="footer-credit">Made with <a href="https://shipsite.ai">ShipSite.ai</a></p>
      </div>
    </footer>
  );
}
