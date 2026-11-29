// Shared helpers for the site's API routes: content negotiation, JSON and
// plain-HTML answers, cookies, hashing, the monthly usage key and the
// fixed-window rate limiter.

export function wantsHtml(request) {
  const accept = request.headers.get("accept") ?? "";
  return accept.includes("text/html");
}

export function json(request, status, body, extraHeaders) {
  const headers = new Headers(extraHeaders);
  headers.set("content-type", "application/json; charset=utf-8");
  headers.set("cache-control", "no-store");
  return new Response(JSON.stringify(body), { status, headers });
}

const PAGE_CSS =
  "body{margin:0;background:#FFFFFF;color:#1F1D1A;font-family:'Nunito','Segoe UI',sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px}" +
  "main{max-width:560px}h1{font-family:'Baloo 2','Trebuchet MS',sans-serif;line-height:1.25}p{line-height:1.6}a{color:#B31E1E}";

/** A human page for a visitor who opens an API address in the browser
 *  (sign-in when it is not connected, a failed checkout start, ...). */
export function simplePage(status, title, paragraphs, linkHref = "/", linkLabel = "Back to Coloring Page Generator") {
  const body = paragraphs.map((p) => `<p>${p}</p>`).join("");
  const html =
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<title>${title} — Coloring Page Generator</title><meta name="robots" content="noindex"><style>${PAGE_CSS}</style></head>` +
    `<body><main><h1>${title}</h1>${body}<p><a href="${linkHref}">${linkLabel}</a></p></main></body></html>`;
  return new Response(html, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}

export function redirect(status, location, extraHeaders) {
  const headers = new Headers(extraHeaders);
  headers.set("location", location);
  return new Response(null, { status, headers });
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function monthKey(ts = Date.now()) {
  const d = new Date(ts);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function nextMonthStart(ts = Date.now()) {
  const d = new Date(ts);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
}

export async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function randomToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hmacSha256Hex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function ipHash(request) {
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  return sha256Hex(`ip:${ip}`);
}

/** Fixed-window limiter backed by D1. Returns true when the call is allowed. */
export async function rateLimit(db, scope, identifier, windowMs, max) {
  const bucket = Math.floor(Date.now() / windowMs);
  const key = `${scope}:${identifier}:${bucket}`;
  const row = await db
    .prepare("SELECT count FROM shipsite_rate_limits WHERE scope_key = ? AND bucket = ?")
    .bind(key, bucket)
    .first();
  const count = (row?.count ?? 0) + 1;
  if (count === 1) {
    await db.prepare("INSERT INTO shipsite_rate_limits (scope_key, bucket, count) VALUES (?, ?, ?)").bind(key, bucket, count).run();
  } else {
    await db.prepare("UPDATE shipsite_rate_limits SET count = ? WHERE scope_key = ? AND bucket = ?").bind(count, key, bucket).run();
  }
  return count <= max;
}
