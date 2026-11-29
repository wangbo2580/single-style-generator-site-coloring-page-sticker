// POST /api/_site/contact — the contact form's store. Rate limited to five
// messages per hour per IP (the contract's rule).

import { json, readJson, ipHash, rateLimit } from "./http.mjs";

export async function handleContact(request, env, db) {
  if (request.method !== "POST") return json(request, 405, { error: "method_not_allowed" });
  const body = await readJson(request);
  const topic = typeof body?.topic === "string" ? body.topic.trim().slice(0, 80) : "";
  const email = typeof body?.email === "string" ? body.email.trim().slice(0, 200) : "";
  const message = typeof body?.message === "string" ? body.message.trim().slice(0, 4000) : "";
  if (!topic || !email || !email.includes("@") || !message) {
    return json(request, 400, { error: "invalid_request" });
  }
  const ip = await ipHash(request);
  if (!(await rateLimit(db, "contact", ip, 3_600_000, 5))) {
    return json(request, 429, { error: "rate_limited" });
  }
  await db
    .prepare("INSERT INTO shipsite_contact_messages (topic, email, message, ip_hash, created_at) VALUES (?, ?, ?, ?, ?)")
    .bind(topic, email, message, ip, Date.now())
    .run();
  return json(request, 200, { ok: true });
}
