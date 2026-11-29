// POST /api/generate/text — the metered cloud generation, the site's only
// metered route (backend contract). Signed-in paid buyers only; anonymous and
// free accounts have a zero cloud allowance, so the route answers 401/403
// before it ever calls the model. The prompt is screened with the payment
// provider's moderation API first. The Replicate token is checked before the
// session: without it the honest answer is replicate_not_connected (the
// launch state), never a sign-in wall for a sign-in that does not exist yet.

import { json, readJson, monthKey, rateLimit } from "./http.mjs";
import { activeOrderForUser, bumpUsage, usageUsed, userForRequest } from "./db.mjs";
import { tierLimit, tierOfPlanId } from "./plans.mjs";
import { moderatePrompt } from "./pay.mjs";

// The plan's image model: FLUX Schnell on Replicate, waited for synchronously
// with `Prefer: wait` (a page takes a few seconds, so no polling route).
const REPLICATE_URL = "https://api.replicate.com/v1/models/black-forest-labs/flux-schnell/predictions";
const LINE_ART_PROMPT =
  "Children's coloring page, clean black-and-white line art: {q}. " +
  "Bold smooth black outlines on a plain white background, no shading, no grayscale fills, no color, " +
  "large simple shapes with closed regions to color, plenty of white space, printable page.";
const SIZES = new Set(["square", "portrait"]);

function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export async function handleGenerate(request, env, db) {
  if (request.method !== "POST") return json(request, 405, { error: "method_not_allowed" });
  // The image model decides whether cloud drawing exists at all. The key is
  // checked before the session so a visitor at the free-first launch sees the
  // honest "not connected" card instead of a sign-in wall.
  if (!env.REPLICATE_API_TOKEN) {
    return json(request, 503, { error: "replicate_not_connected", detail: "REPLICATE_API_TOKEN is not set on this Worker" });
  }
  const user = await userForRequest(db, request);
  if (!user) return json(request, 401, { error: "sign_in_required" });
  const body = await readJson(request);
  const description = typeof body?.description === "string" ? body.description.trim().slice(0, 600) : "";
  if (!description) return json(request, 400, { error: "invalid_request", detail: "description_required" });
  const size = SIZES.has(body?.size) ? body.size : "portrait";

  const order = await activeOrderForUser(db, user.user_id);
  const tier = order ? tierOfPlanId(order.plan_id) : "free";
  if (!order || tier === "free") {
    return json(request, 403, { error: "upgrade_required", upgrade: "/pricing/" });
  }
  const limit = tierLimit(tier);
  const period = monthKey();
  const used = await usageUsed(db, user.user_id, period);
  if (used >= limit) {
    return json(request, 403, { error: "quota_exhausted", tier, used, limit, upgrade: "/pricing/" });
  }
  // Six generations a minute per account, on top of the monthly page quota.
  if (!(await rateLimit(db, "generate", user.user_id, 60_000, 6))) {
    return json(request, 429, { error: "rate_limited" });
  }

  const prompt = LINE_ART_PROMPT.replace("{q}", description);
  const decision = await moderatePrompt(env, prompt, user.user_id);
  if (decision === "flag" || decision === "deny") return json(request, 400, { error: "moderation_blocked" });
  if (decision === "error") return json(request, 503, { error: "moderation_unavailable" });

  // One synchronous Replicate call. Any provider trouble — a non-ok answer, a
  // prediction that is not "succeeded" inside the wait window, an unreadable
  // output file — is 502 provider_failed and never counts a page.
  let pngBase64 = "";
  try {
    const res = await fetch(REPLICATE_URL, {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.REPLICATE_API_TOKEN}`,
        "content-type": "application/json",
        prefer: "wait",
      },
      body: JSON.stringify({
        input: { prompt, output_format: "png", aspect_ratio: size === "square" ? "1:1" : "3:4" },
      }),
      signal: AbortSignal.timeout(90_000),
    });
    if (!res.ok) return json(request, 502, { error: "provider_failed" });
    const prediction = await res.json();
    if (prediction?.status !== "succeeded") return json(request, 502, { error: "provider_failed" });
    const output = Array.isArray(prediction.output) ? prediction.output : [prediction.output];
    const url = output.find((value) => typeof value === "string" && value.startsWith("https://"));
    if (!url) return json(request, 502, { error: "provider_failed" });
    const file = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (!file.ok) return json(request, 502, { error: "provider_failed" });
    pngBase64 = toBase64(await file.arrayBuffer());
  } catch {
    return json(request, 502, { error: "provider_failed" });
  }
  if (!pngBase64) return json(request, 502, { error: "provider_failed" });

  await bumpUsage(db, user.user_id, period);
  return json(request, 200, {
    image_png_base64: pngBase64,
    pages_remaining: Math.max(0, limit - used - 1),
    tier,
  });
}
