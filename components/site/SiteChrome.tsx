import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { ChromeActions, EventTracker } from "./ChromeClient";

// The site's shared chrome: header (logo left, links grouped close, actions
// right) and footer (groups, brand line, smallprint). Each page renders both.

export function SiteHeader({ config, path }: { config: SiteConfig; path: string }) {
  const logoHref = config.brandLogo ?? "/brand/logo.svg";
  const s = uiStringsFor(config.language);
  const navLinks = (config.nav ?? []).filter((item) => item.href !== "/account/");
  return (
    <header className="site-header">
      <div className="container header-bar">
        <a className="brand" href="/" aria-label={`${config.brandName} home`}>
          <span className="brand-mark" aria-hidden="true">
            <img src={logoHref} width={22} height={22} alt="" />
          </span>
          <span className="brand-name">{config.brandName}</span>
        </a>
        <nav className="header-nav" aria-label={s.chrome.mainNav}>
          {navLinks.map((item) => (
            <a key={item.href} href={item.href} aria-current={item.href === path ? "page" : undefined}>
              {item.label}
            </a>
          ))}
        </nav>
        <ChromeActions config={config} path={path} />
      </div>
    </header>
  );
}

export function SiteFooter({ config, path }: { config: SiteConfig; path: string }) {
  const groups = config.footerGroups ?? [];
  const logoHref = config.brandLogo ?? "/brand/logo.svg";
  const s = uiStringsFor(config.language);
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <a className="brand" href="/" aria-label={`${config.brandName} home`}>
            <span className="brand-mark" aria-hidden="true">
              <img src={logoHref} width={22} height={22} alt="" />
            </span>
            <span className="brand-name">{config.brandName}</span>
          </a>
          <p className="footer-tagline">{s.chrome.tagline}</p>
        </div>
        {groups.map((group) => (
          <nav key={group.title} className="footer-group" aria-label={group.title}>
            <h2 className="footer-title">{group.title}</h2>
            <ul className="footer-links">
              {group.links.map((link) => (
                <li key={link.href}>
                  <a href={link.href} aria-current={link.href === path ? "page" : undefined}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="container footer-note-row">
        <p className="footer-note">{config.footerNote}</p>
        <EventTracker />
      </div>
    </footer>
  );
}
