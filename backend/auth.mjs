// Google sign-in: start (browser redirect or JSON), callback (code exchange,
// session), me, logout. Sessions are opaque random tokens; only their SHA-256
// hash is stored.

import { json, redirect, wantsHtml, simplePage, randomToken, hmacSha256Hex, monthKey, nextMonthStart, rateLimit, ipHash } from "./http.mjs";
import {
  STATE_COOKIE,
  cookieValue,
  createSession,
  destroySession,
  sessionSetCookie,
  stateSetCookie,
  upsertUserByGoogleSub,
  userForRequest,
  activeOrderForUser,
  usageUsed,
} from "./db.mjs";
import { planById, tierOfPlanId, tierLimit } from "./plans.mjs";

const AUTH_SCOPE = "openid email profile";

function safeReturnTo(raw) {
  return typeof raw === "string" && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/account/";
}

function notConnected(request, env) {
  return wantsHtml(request)
    ? simplePage(
        503,
        "Sign-in isn't connected yet",
        [
          "This site signs you in through Google, and its Google client isn't linked yet.",
          "Everything in the photo tool works without an account — photos never leave your device.",
        ],
        "/photo-to-coloring-page/",
        "Use the free photo tool",
      )
    : json(request, 503, { error: "google_not_connected" });
}

export async function handleStart(request, env, url, db) {
  const clientId = env.GOOGLE_CLIENT_ID;
  const clientSecret = env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return notConnected(request, env);
  const ip = await ipHash(request);
  if (!(await rateLimit(db, "authstart", ip, 60_000, 10))) return json(request, 429, { error: "rate_limited" });
  const returnTo = safeReturnTo(url.searchParams.get("return_to"));
  const nonce = randomToken().slice(0, 24);
  const payload = `${nonce}.${Date.now()}.${returnTo}`;
  const sig = await hmacSha256Hex(clientSecret, payload);
  const state = `${payload}.${sig}`;
  const redirectUri = `${url.origin}/api/auth/google/callback`;
  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("scope", AUTH_SCOPE);
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("prompt", "select_account");
  const headers = new Headers();
  headers.append("set-cookie", stateSetCookie(state, 600));
  if (wantsHtml(request)) return redirect(302, authUrl.toString(), headers);
  return json(request, 200, { redirect_url: authUrl.toString() }, headers);
}

function decodeIdToken(idToken) {
  const part = idToken.split(".")[1] ?? "";
  const normalized = part.replaceAll("-", "+").replaceAll("_", "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(padded), (c) => c.charCodeAt(0))));
}

export async function handleCallback(request, env, url, db) {
  const clientId = env.GOOGLE_CLIENT_ID;
  const clientSecret = env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return notConnected(request, env);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expectedState = cookieValue(request, STATE_COOKIE);
  const fail = (message) =>
    wantsHtml(request)
      ? redirect(302, `/account/?signin=failed`)
      : json(request, 400, { error: message });
  if (!code || !state || !expectedState || state !== expectedState) return fail("invalid_state");
  const [nonce, issued, returnTo, sig] = state.split(".");
  if (!nonce || !issued || Date.now() - Number(issued) > 600_000) return fail("expired_state");
  const expectedSig = await hmacSha256Hex(clientSecret, `${nonce}.${issued}.${returnTo}`);
  if (sig !== expectedSig) return fail("invalid_state");
  let claims;
  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${url.origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!tokenRes.ok) return fail("oauth_failed");
    const tokens = await tokenRes.json();
    if (!tokens?.id_token) return fail("oauth_failed");
    claims = decodeIdToken(tokens.id_token);
  } catch {
    return fail("oauth_failed");
  }
  if (!claims?.sub) return fail("oauth_failed");
  const userId = await upsertUserByGoogleSub(db, { sub: claims.sub, email: claims.email });
  const token = await createSession(db, userId);
  const headers = new Headers();
  headers.append("set-cookie", sessionSetCookie(token));
  headers.append("set-cookie", stateSetCookie("", 0));
  if (wantsHtml(request)) return redirect(302, safeReturnTo(returnTo), headers);
  return json(request, 200, { signed_in: true }, headers);
}

export async function handleMe(request, env, db) {
  const user = await userForRequest(db, request);
  if (!user) return json(request, 200, { signed_in: false });
  const order = await activeOrderForUser(db, user.user_id);
  const tier = order ? tierOfPlanId(order.plan_id) : "free";
  const def = order ? planById(order.plan_id) : null;
  const period = monthKey();
  const used = await usageUsed(db, user.user_id, period);
  return json(request, 200, {
    signed_in: true,
    email: user.email,
    tier,
    plan: order
      ? { id: order.plan_id, name: def?.name ?? order.plan_id, status: order.status, renews_at: order.period_end }
      : null,
    usage: { used, limit: tierLimit(tier), period, resets_at: nextMonthStart() },
  });
}

export async function handleLogout(request, env, url, db) {
  await destroySession(db, request);
  const headers = new Headers();
  headers.append("set-cookie", sessionSetCookie("", 0));
  if (wantsHtml(request)) return redirect(302, "/", headers);
  return json(request, 200, { signed_in: false }, headers);
}
