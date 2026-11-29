// POST /api/generate — the metered cloud generation. Signed-in buyers only;
// anonymous and free accounts have a zero allowance. The prompt is screened
// with the payment provider's moderation API before it reaches the model.
// The OPENAI key is checked before the session: without it the honest answer
// is openai_not_connected (the launch state), never a sign-in wall.

import { json, readJson, monthKey, rateLimit } from "./http.mjs";
import { activeOrderForUser, bumpUsage, usageUsed, userForRequest } from "./db.mjs";
import { tierLimit, tierOfPlanId } from "./plans.mjs";
import { moderatePrompt } from "./pay.mjs";

const OPENAI_URL = "https://api.openai.com/v1/images/generations";
const SIZES = new Set(["1024x1024", "1024x1536", "1536x1024"]);

export async function handleGenerate(request, env, db) {
  if (request.method !== "POST") return json(request, 405, { error: "method_not_allowed" });
  // The image model decides whether cloud drawing exists at all. The key is
  // checked before the session so a visitor at the free-first launch sees the
  // honest "not connected" card instead of a sign-in wall for a sign-in that
  // does not exist yet.
  if (!env.OPENAI_API_KEY) return json(request, 503, { error: "openai_not_connected" });
  const user = await userForRequest(db, request);
  if (!user) return json(request, 401, { error: "sign_in_required" });
  const body = await readJson(request);
  const description = typeof body?.description === "string" ? body.description.trim().slice(0, 500) : "";
  if (!description) return json(request, 400, { error: "invalid_request", detail: "description_required" });
  const size = SIZES.has(body?.size) ? body.size : "1024x1024";

  const order = await activeOrderForUser(db, user.user_id);
  const tier = order ? tierOfPlanId(order.plan_id) : "free";
  const limit = tierLimit(tier);
  const period = monthKey();
  const used = await usageUsed(db, user.user_id, period);
  if (used >= limit) {
    return json(request, 402, { error: "quota_exhausted", tier, used, limit, upgrade: "/pricing/" });
  }
  if (!(await rateLimit(db, "generate", user.user_id, 60_000, 10))) {
    return json(request, 429, { error: "rate_limited" });
  }

  const prompt =
    `Children's coloring page, clean black-and-white line art: ${description}. ` +
    "Bold smooth outlines only, no shading, no grayscale fills, no color, large simple shapes, plenty of white space, printable page.";
  const decision = await moderatePrompt(env, prompt, user.user_id);
  if (decision === "flag" || decision === "deny") return json(request, 400, { error: "moderation_blocked" });
  if (decision === "error") return json(request, 503, { error: "moderation_unavailable" });

  let payload;
  try {
    const res = await fetch(OPENAI_URL, {
      method: "POST",
      headers: { authorization: `Bearer ${env.OPENAI_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ model: "gpt-image-1", prompt, size, n: 1 }),
      signal: AbortSignal.timeout(120_000),
    });
    // A 400 from the image model is its content policy refusing the prompt.
    if (res.status === 400) return json(request, 400, { error: "moderation_blocked" });
    if (!res.ok) return json(request, 502, { error: "provider_error" });
    payload = await res.json();
  } catch {
    return json(request, 502, { error: "provider_error" });
  }
  const image = payload?.data?.[0]?.b64_json;
  if (!image) return json(request, 502, { error: "provider_error" });

  await bumpUsage(db, user.user_id, period);
  const remaining = Math.max(0, limit - used - 1);
  return json(request, 200, { image_png_base64: image, remaining, tier });
}
