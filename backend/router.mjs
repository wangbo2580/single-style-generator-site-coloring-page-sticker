// The site's API router. worker.mjs hands every /api request here; each route
// is a small module under backend/.

import { json } from "./http.mjs";
import { handleGenerate } from "./generate.mjs";
import { handlePlan, handleCheckout, handleReturn, handlePortal, handleWebhook } from "./pay.mjs";
import { handleStart, handleCallback, handleMe, handleLogout } from "./auth.mjs";
import { handleContact } from "./contact.mjs";
import { handleEvents } from "./events.mjs";
import { ensureSchema } from "./schema.mjs";

export async function handleApiRequest(request, env) {
  const db = env.DB;
  if (!db) return json(request, 503, { error: "storage_unavailable" });
  await ensureSchema(db);
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/api";
  switch (path) {
    case "/api/generate/text":
      return handleGenerate(request, env, db);
    case "/api/pay/plan":
      return handlePlan(request, env, db);
    case "/api/pay/checkout":
      return handleCheckout(request, env, url, db);
    case "/api/pay/return":
      return handleReturn(request, env, url, db);
    case "/api/pay/portal":
      return handlePortal(request, env, url, db);
    case "/api/pay/webhook":
      return handleWebhook(request, env, url, db);
    case "/api/auth/google/start":
      return handleStart(request, env, url, db);
    case "/api/auth/google/callback":
      return handleCallback(request, env, url, db);
    case "/api/auth/me":
      return handleMe(request, env, db);
    case "/api/auth/logout":
      return handleLogout(request, env, url, db);
    case "/api/_site/contact":
      return handleContact(request, env, db);
    case "/api/_site/events":
      return handleEvents(request, env, db);
    default:
      return json(request, 404, { error: "not_found" });
  }
}
