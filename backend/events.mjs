// POST /api/_site/events — the site's own analytics line. The client helpers
// in lib/events.ts push here; each row keeps the analytics ids the site's
// config declares so the owner's dashboard can attribute the events.

import { json, readJson, ipHash, rateLimit } from "./http.mjs";
import siteConfig from "../lib/site-config.json";

const NAME_RE = /^[a-zA-Z0-9_.:-]{1,64}$/;

export async function handleEvents(request, env, db) {
  if (request.method !== "POST") return json(request, 405, { error: "method_not_allowed" });
  const ip = await ipHash(request);
  if (!(await rateLimit(db, "events", ip, 60_000, 120))) return json(request, 429, { error: "rate_limited" });
  const body = await readJson(request);
  const events = Array.isArray(body?.events) ? body.events : [body];
  let stored = 0;
  for (const event of events.slice(0, 20)) {
    const name = typeof event?.name === "string" && NAME_RE.test(event.name) ? event.name : null;
    if (!name) continue;
    let propsJson = null;
    if (event?.props && typeof event.props === "object") {
      const serialized = JSON.stringify(event.props);
      if (serialized.length <= 2000) propsJson = serialized;
    }
    const path = typeof event?.path === "string" ? event.path.slice(0, 200) : null;
    const ts = typeof event?.ts === "number" && Number.isFinite(event.ts) ? Math.min(Date.now() + 60_000, event.ts) : Date.now();
    await db
      .prepare("INSERT INTO shipsite_events (name, props_json, path, created_at) VALUES (?, ?, ?, ?)")
      .bind(name, propsJson, path, ts)
      .run();
    stored += 1;
  }
  const tags = Array.isArray(siteConfig.analyticsTags) ? siteConfig.analyticsTags : [];
  return json(request, 200, { ok: true, stored, analytics_tags: tags });
}
