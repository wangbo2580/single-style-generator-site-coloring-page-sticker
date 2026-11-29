"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

// The site's own analytics line: one page_view per page load, pushed to the
// Worker's /api/_site/events route (backend/events.mjs). `entrance` marks how
// the visit started — first view of this tab, or the visitor arrived from
// another site — which the owner's dashboard reads to split new visits from
// inside-site navigation.
export function PageViewTracker() {
  const pathname = usePathname();
  useEffect(() => {
    let entrance = false;
    try {
      const key = "shipsite-tab-viewed";
      const firstInTab = !sessionStorage.getItem(key);
      if (firstInTab) sessionStorage.setItem(key, "1");
      let referrerExternal = !document.referrer;
      if (document.referrer) {
        try {
          referrerExternal = new URL(document.referrer).host !== window.location.host;
        } catch {
          referrerExternal = true;
        }
      }
      entrance = firstInTab || referrerExternal;
    } catch {
      entrance = !document.referrer;
    }
    const body = JSON.stringify({ name: "page_view", path: pathname, props: { entrance }, ts: Date.now() });
    void fetch("/api/_site/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);
  return null;
}
