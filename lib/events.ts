/** Site events: pushed to window.__shipsiteEvents and sent to the site's own
 *  Worker (/api/_site/events). One helper, used by the tools and the chrome. */

type TrackProps = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    __shipsiteEvents?: unknown[];
  }
}

export function track(name: string, props: TrackProps = {}): void {
  if (typeof window === "undefined") return;
  (window.__shipsiteEvents ??= []).push({ name, ...props, ts: Date.now() });
  const body = JSON.stringify({ name, props });
  try {
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      navigator.sendBeacon("/api/_site/events", new Blob([body], { type: "application/json" }));
      return;
    }
  } catch {
    /* fall through to fetch */
  }
  try {
    void fetch("/api/_site/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
    });
  } catch {
    /* events are best-effort */
  }
}

/** page_view with the session's entrance count (1 = first page of the visit). */
export function trackPageView(): void {
  if (typeof window === "undefined") return;
  let entrances = 1;
  try {
    entrances = Number(window.sessionStorage.getItem("cg_entrances") ?? "0") + 1;
    window.sessionStorage.setItem("cg_entrances", String(entrances));
  } catch {
    /* private mode: default to 1 */
  }
  track("page_view", { path: window.location.pathname, entrances, first_in_session: entrances === 1 });
}

const EXAMPLE_EVENT = "cg:draw-example";

/** Example chips: ask the home tool to fill and run a description. */
export function requestExample(text: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<string>(EXAMPLE_EVENT, { detail: text }));
}

/** The home tool subscribes; returns an unsubscribe fn. */
export function onExample(cb: (text: string) => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const handler = (e: Event) => cb((e as CustomEvent<string>).detail);
  window.addEventListener(EXAMPLE_EVENT, handler);
  return () => window.removeEventListener(EXAMPLE_EVENT, handler);
}
