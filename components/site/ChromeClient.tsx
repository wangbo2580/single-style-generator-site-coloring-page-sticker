"use client";

// The site chrome's interactive parts: the phone menu, the auth actions
// (sign-in control with data-shipsite-google-login, sign-out) and the
// page-view tracker. Everything is the site's own code.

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
  const [auth, setAuth] = useState<"unknown" | "out" | "in">("unknown");
  const strings = uiStringsFor(config.language);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/me", { headers: { accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : { signed_in: false }))
      .then((d) => {
        if (alive) setAuth(d?.signed_in ? "in" : "out");
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [menuOpen]);

  const signOut = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // the cookie clear is what matters; go home either way
    }
    window.location.href = "/";
  };

  const navLinks = config.nav ?? [];
  const returnTo = encodeURIComponent(path || "/");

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
            <a key={item.href} href={item.href} aria-current={item.href === path ? "page" : undefined}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="menu-actions">
          {auth === "in" ? (
            <>
              <a className="btn-outline" href="/account/">
                {strings.chrome.account}
              </a>
              <button type="button" className="quiet-link" onClick={() => void signOut()}>
                {strings.chrome.signOut}
              </button>
            </>
          ) : (
            <>
              <a className="btn-outline" href="/account/">
                {strings.chrome.account}
              </a>
              <a
                className="quiet-link google-login"
                href={`/api/auth/google/start?return_to=${returnTo}`}
                data-shipsite-google-login
              >
                {strings.chrome.signIn}
              </a>
            </>
          )}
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
