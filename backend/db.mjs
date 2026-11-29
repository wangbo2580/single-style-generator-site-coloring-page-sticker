// D1 queries for users, sessions, orders and usage counts.

import { randomToken, sha256Hex, monthKey } from "./http.mjs";

export const SESSION_COOKIE = "shipsite_session";
export const STATE_COOKIE = "shipsite_oauth_state";
const SESSION_TTL_MS = 30 * 24 * 3600 * 1000;

export function cookieValue(request, name) {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

export function sessionSetCookie(token, maxAgeSeconds = Math.floor(SESSION_TTL_MS / 1000)) {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}

export function stateSetCookie(value, maxAgeSeconds) {
  return `${STATE_COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}

export async function createSession(db, userId) {
  const token = randomToken();
  const id = await sha256Hex(token);
  const expiresAt = Date.now() + SESSION_TTL_MS;
  await db.prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)").bind(id, userId, expiresAt).run();
  return token;
}

/** The signed-in user row for this request's session cookie, or null. */
export async function userForRequest(db, request) {
  const token = cookieValue(request, SESSION_COOKIE);
  if (!token) return null;
  const id = await sha256Hex(token);
  const row = await db
    .prepare(
      "SELECT users.id AS user_id, users.google_sub, users.email, sessions.expires_at, sessions.id AS session_id FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.id = ?",
    )
    .bind(id)
    .first();
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    await db.prepare("DELETE FROM sessions WHERE id = ?").bind(id).run();
    return null;
  }
  return row;
}

export async function destroySession(db, request) {
  const token = cookieValue(request, SESSION_COOKIE);
  if (!token) return;
  const id = await sha256Hex(token);
  await db.prepare("DELETE FROM sessions WHERE id = ?").bind(id).run();
}

export async function upsertUserByGoogleSub(db, { sub, email }) {
  const existing = await db.prepare("SELECT id FROM users WHERE google_sub = ?").bind(sub).first();
  if (existing) {
    if (email) await db.prepare("UPDATE users SET email = ? WHERE id = ?").bind(email, existing.id).run();
    return existing.id;
  }
  const id = crypto.randomUUID();
  await db.prepare("INSERT INTO users (id, google_sub, email, created_at) VALUES (?, ?, ?, ?)").bind(id, sub, email ?? "", Date.now()).run();
  return id;
}

/** The live paid plan for a user: the newest order whose paid period is still running. */
export async function activeOrderForUser(db, userId) {
  return db
    .prepare(
      "SELECT * FROM subscriptions_orders WHERE user_id = ? AND status = 'active' AND period_end > ? ORDER BY period_end DESC LIMIT 1",
    )
    .bind(userId, Date.now())
    .first();
}

/** One pending checkout per session + plan until it is returned to (the
 *  contract's idempotency rule); pending orders older than an hour are ignored. */
export async function pendingOrderForUserPlan(db, userId, planId) {
  return db
    .prepare(
      "SELECT * FROM subscriptions_orders WHERE user_id = ? AND plan_id = ? AND status = 'pending' AND checkout_url IS NOT NULL AND created_at > ? ORDER BY created_at DESC LIMIT 1",
    )
    .bind(userId, planId, Date.now() - 3600 * 1000)
    .first();
}

export async function usageUsed(db, userId, period = monthKey()) {
  const row = await db
    .prepare("SELECT pages_used FROM generation_usage WHERE account_id = ? AND period = ?")
    .bind(userId, period)
    .first();
  return row?.pages_used ?? 0;
}

export async function bumpUsage(db, userId, period = monthKey()) {
  await db
    .prepare(
      "INSERT INTO generation_usage (account_id, period, pages_used, last_generated_at) VALUES (?, ?, 1, ?) ON CONFLICT (account_id, period) DO UPDATE SET pages_used = pages_used + 1, last_generated_at = excluded.last_generated_at",
    )
    .bind(userId, period, new Date().toISOString())
    .run();
}
