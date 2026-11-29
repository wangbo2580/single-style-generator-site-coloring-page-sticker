"use client";

// The site chrome's interactive parts: the phone menu, the account link and
// the page-view tracker. Everything is the site's own code. Sign-in returns
// with the paid plans; at the free-first launch there is nothing to sign in
// for, so the chrome carries no sign-in control.

import { useEffect, useRef, useState } from "react";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { trackPageView, track } from "@/lib/events";

type ChromeActionsProps = {
  config: SiteConfig;
  path: string;
};

export function ChromeActions({ config, path }: ChromeActionsProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const strings = uiStringsFor(config.language);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [menuOpen]);

  const navLinks = config.nav ?? [];

  return (
    <div className="header-actions" ref={menuRef}>
      <button
        type="button"
        className="btn-secondary menu-button"
        aria-expanded={menuOpen}
        aria-controls="site-menu"
        onClick={() => setMenuOpen((v) => !v)}
      >
        {menuOpen ? strings.chrome.menuClose : strings.chrome.menuOpen}
      </button>
      <div id="site-menu" className={menuOpen ? "menu-panel is-open" : "menu-panel"}>
        <nav aria-label={strings.chrome.mainNav} className="menu-nav">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              aria-current={item.href.replace(/\/+$/, "") === path ? "page" : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="menu-actions">
          <a className="btn-outline" href="/account/">
            {strings.chrome.account}
          </a>
        </div>
      </div>
    </div>
  );
}

export function EventTracker() {
  useEffect(() => {
    trackPageView();
    const onCheckoutClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.("[data-shipsite-checkout]") as HTMLElement | null;
      if (el) {
        track("checkout", {
          plan: el.dataset.product ?? "",
          landing: el.dataset.landing ?? window.location.pathname,
        });
      }
    };
    document.addEventListener("click", onCheckoutClick);
    return () => document.removeEventListener("click", onCheckoutClick);
  }, []);
  return null;
}
