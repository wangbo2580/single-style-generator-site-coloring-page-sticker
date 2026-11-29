// Payments (Creem) and the pricing facts route: plan, checkout, return,
// portal and the signed webhook that grants and revokes plans.
//
// Creem specifics (creem.io/SKILL.md): the API key chooses the host —
// `creem_test_…` keys talk to https://test-api.creem.io, live keys to
// https://api.creem.io. Requests carry the key in the `x-api-key` header.
// Webhooks sign the raw body with HMAC-SHA256 (hex) in `creem-signature`.
// Generative-AI products must screen every prompt with
// POST /v1/moderation/prompt and generate only on "allow".

import { PLANS, planById, productExternalId } from "./plans.mjs";
import { json, redirect, wantsHtml, simplePage, hmacSha256Hex, monthKey, nextMonthStart } from "./http.mjs";
import { activeOrderForUser, pendingOrderForUserPlan, usageUsed, userForRequest } from "./db.mjs";
import { tierLimit, tierOfPlanId } from "./plans.mjs";

const CHECKOUT_FIELDS =
  "?filter=external_id";

function creemBase(apiKey) {
  return typeof apiKey === "string" && apiKey.startsWith("creem_test_") ? "https://test-api.creem.io" : "https://api.creem.io";
}

async function creemFetch(env, path, init, timeoutMs = 15_000) {
  return fetch(`${creemBase(env.PAYMENT_API_KEY)}${path}`, {
    ...init,
    headers: { "x-api-key": env.PAYMENT_API_KEY, "content-type": "application/json", ...(init?.headers ?? {}) },
    signal: AbortSignal.timeout(timeoutMs),
  });
}

const productIdCache = new Map();

/** Catalog as code: find the tier's product by its stable external_id, create
 *  it when the store does not have it yet. Returns the Creem product id. */
async function ensureProduct(env, planId) {
  const cached = productIdCache.get(planId);
  if (cached) return cached;
  const def = planById(planId);
  const externalId = productExternalId(planId);
  if (!def || !externalId) return null;
  let product = null;
  try {
    const search = await creemFetch(env, `/v1/products/search${CHECKOUT_FIELDS}=${encodeURIComponent(externalId)}`);
    if (search.ok) {
      const data = await search.json().catch(() => null);
      const items = data?.items ?? data?.data ?? [];
      product = items.find((p) => p.external_id === externalId) ?? null;
    }
    if (!product) {
      const created = await creemFetch(env, "/v1/products", {
        method: "POST",
        body: JSON.stringify({
          external_id: externalId,
          name: `Coloring Page Generator — ${def.name}`,
          description: `${def.cloud_generations_per_month} cloud text-to-coloring-page generations a month, ${
            def.commercial_use ? "commercial use included" : "personal and classroom use"
          }. Photo coloring pages stay free and on-device.`,
          price: Math.round(def.price_usd * 100),
          currency: "USD",
          billing_type: "recurring",
          billing_period: def.interval === "year" ? "every-year" : "every-month",
          tax_category: "saas",
        }),
      });
      if (!created.ok) return null;
      product = await created.json().catch(() => null);
    }
  } catch {
    return null;
  }
  const id = product?.id ?? null;
  if (id) productIdCache.set(planId, id);
  return id;
}

/** One-line entitlements answer the pricing page and QA both read. */
export async function handlePlan(request, env, db) {
  const user = await userForRequest(db, request);
  const body = {
    signed_in: false,
    billing_default: PLANS.billing_default,
    currency: PLANS.currency,
    value_metric: PLANS.value_metric,
    free: PLANS.free,
    plans: PLANS.plans,
  };
  if (user) {
    body.signed_in = true;
    body.email = user.email;
    const order = await activeOrderForUser(db, user.user_id);
    const tier = order ? tierOfPlanId(order.plan_id) : "free";
    body.tier = tier;
    const def = order ? planById(order.plan_id) : null;
    body.plan = order
      ? { id: order.plan_id, name: def?.name ?? order.plan_id, status: order.status, renews_at: order.period_end }
      : null;
    const period = monthKey();
    body.usage = {
      used: await usageUsed(db, user.user_id, period),
      limit: tierLimit(tier),
      period,
      resets_at: nextMonthStart(),
    };
  }
  return json(request, 200, body);
}

export async function handleCheckout(request, env, url, db) {
  const planId = url.searchParams.get("plan") ?? "";
  if (!planById(planId)) {
    return wantsHtml(request)
      ? simplePage(400, "That plan isn't offered", ["The plans page has the current options."], "/pricing/", "See the plans")
      : json(request, 400, { error: "invalid_plan" });
  }
  const user = await userForRequest(db, request);
  if (!user) {
    const back = `/api/auth/google/start?return_to=${encodeURIComponent(`/api/pay/checkout?plan=${planId}`)}`;
    return wantsHtml(request) ? redirect(302, back) : json(request, 401, { error: "sign_in_required" });
  }
  if (!env.PAYMENT_API_KEY) {
    return wantsHtml(request)
      ? simplePage(
          503,
          "Checkout isn't connected yet",
          ["The owner hasn't finished connecting billing yet.", "The photo tool is free and needs no account."],
          "/photo-to-coloring-page/",
          "Use the free photo tool",
        )
      : json(request, 503, { error: "payment_not_connected" });
  }
  const existing = await pendingOrderForUserPlan(db, user.user_id, planId);
  if (existing?.checkout_url) return redirect(302, existing.checkout_url);

  const productId = await ensureProduct(env, planId);
  if (!productId) {
    return wantsHtml(request)
      ? simplePage(502, "Checkout couldn't start", ["The payment provider didn't answer. Please try again in a moment."], "/pricing/", "Back to the plans")
      : json(request, 502, { error: "provider_error" });
  }
  const orderId = crypto.randomUUID();
  let checkout = null;
  try {
    const res = await creemFetch(env, "/v1/checkouts", {
      method: "POST",
      body: JSON.stringify({
        product_id: productId,
        success_url: `${url.origin}/api/pay/return?order_id=${orderId}`,
        request_id: orderId,
        customer: { email: user.email },
        metadata: {
          shipsite_project_id: env.SHIPSITE_PROJECT_ID ?? "",
          shipsite_tier_id: planId,
          shipsite_user_id: user.user_id,
        },
      }),
    });
    checkout = res.ok ? await res.json().catch(() => null) : null;
  } catch {
    checkout = null;
  }
  const checkoutUrl = checkout?.checkout_url ?? null;
  const now = Date.now();
  await db
    .prepare(
      "INSERT INTO subscriptions_orders (id, user_id, plan_id, status, provider, provider_checkout_id, checkout_url, created_at, updated_at) VALUES (?, ?, ?, ?, 'creem', ?, ?, ?, ?)",
    )
    .bind(orderId, user.user_id, planId, checkoutUrl ? "pending" : "failed", checkout?.id ?? null, checkoutUrl, now, now)
    .run();
  if (!checkoutUrl) {
    return wantsHtml(request)
      ? simplePage(502, "Checkout couldn't start", ["The payment provider didn't answer. Please try again in a moment."], "/pricing/", "Back to the plans")
      : json(request, 502, { error: "provider_error" });
  }
  return redirect(302, checkoutUrl);
}

export async function handleReturn(request, env, url, db) {
  const orderId = url.searchParams.get("order_id") ?? "";
  const row = orderId
    ? await db.prepare("SELECT status FROM subscriptions_orders WHERE id = ?").bind(orderId).first()
    : null;
  const status = row?.status === "active" ? "active" : row?.status === "pending" ? "pending" : "failed";
  if (wantsHtml(request)) return redirect(302, `/account/?order=${status}`);
  return json(request, 200, { status });
}

export async function handlePortal(request, env, url, db) {
  if (!env.PAYMENT_API_KEY) {
    return wantsHtml(request)
      ? simplePage(503, "Billing isn't connected yet", ["The owner hasn't finished connecting billing yet."], "/pricing/", "See the plans")
      : json(request, 503, { error: "payment_not_connected" });
  }
  const user = await userForRequest(db, request);
  if (!user) {
    const back = `/api/auth/google/start?return_to=${encodeURIComponent("/account/")}`;
    return wantsHtml(request) ? redirect(302, back) : json(request, 401, { error: "sign_in_required" });
  }
  const order = await activeOrderForUser(db, user.user_id);
  if (!order?.provider_customer_id) {
    return wantsHtml(request) ? redirect(302, "/account/") : json(request, 404, { error: "no_subscription" });
  }
  let data = null;
  try {
    const res = await creemFetch(env, "/v1/customers/billing", {
      method: "POST",
      body: JSON.stringify({ customer_id: order.provider_customer_id }),
    });
    data = await res.json().catch(() => null);
  } catch {
    data = null;
  }
  const portalUrl = data?.portal_url ?? data?.url ?? null;
  if (!portalUrl) {
    return wantsHtml(request)
      ? simplePage(502, "Billing portal couldn't open", ["Please try again in a moment."], "/account/", "Back to your account")
      : json(request, 502, { error: "provider_error" });
  }
  if (wantsHtml(request)) return redirect(302, portalUrl);
  return json(request, 200, { url: portalUrl });
}

async function findOrderForSubscription(db, sub) {
  if (sub?.id) {
    const bySub = await db
      .prepare("SELECT * FROM subscriptions_orders WHERE provider_subscription_id = ? ORDER BY created_at DESC LIMIT 1")
      .bind(sub.id)
      .first();
    if (bySub) return bySub;
  }
  const userId = sub?.metadata?.shipsite_user_id;
  if (userId) {
    return db
      .prepare("SELECT * FROM subscriptions_orders WHERE user_id = ? AND status IN ('pending','active') ORDER BY created_at DESC LIMIT 1")
      .bind(userId)
      .first();
  }
  return null;
}

function parseDate(value) {
  const t = typeof value === "string" ? Date.parse(value) : Number(value);
  return Number.isFinite(t) ? t : null;
}

export async function handleWebhook(request, env, url, db) {
  if (request.method !== "POST") return json(request, 405, { error: "method_not_allowed" });
  const secret = env.CREEM_WEBHOOK_SECRET;
  const raw = await request.text();
  if (!secret) return json(request, 401, { error: "not_configured" });
  const sig = request.headers.get("creem-signature") ?? "";
  const expected = await hmacSha256Hex(secret, raw);
  if (!sig || sig !== expected) return json(request, 401, { error: "invalid_signature" });
  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return json(request, 400, { error: "invalid_payload" });
  }
  const eventId = event?.id;
  if (!eventId) return json(request, 400, { error: "invalid_payload" });
  const inserted = await db
    .prepare("INSERT INTO shipsite_webhook_events (event_id, received_at) VALUES (?, ?) ON CONFLICT (event_id) DO NOTHING RETURNING event_id")
    .bind(eventId, Date.now())
    .first();
  if (!inserted) return json(request, 200, { ok: true, duplicate: true });

  const type = event?.eventType ?? "";
  const obj = event?.object ?? {};
  const now = Date.now();

  if (type === "checkout.completed") {
    const orderId = obj.request_id ?? null;
    const meta = obj.metadata ?? {};
    let order = orderId
      ? await db.prepare("SELECT * FROM subscriptions_orders WHERE id = ?").bind(orderId).first()
      : null;
    if (!order && obj.id) {
      order = await db
        .prepare("SELECT * FROM subscriptions_orders WHERE provider_checkout_id = ? ORDER BY created_at DESC LIMIT 1")
        .bind(obj.id)
        .first();
    }
    if (!order && meta.shipsite_user_id) {
      order = await db
        .prepare("SELECT * FROM subscriptions_orders WHERE user_id = ? AND status = 'pending' ORDER BY created_at DESC LIMIT 1")
        .bind(meta.shipsite_user_id)
        .first();
    }
    if (order) {
      const periodEnd = parseDate(obj.subscription?.current_period_end_date) ?? now + 31 * 24 * 3600 * 1000;
      const amount = typeof obj.order?.amount_paid === "number" ? obj.order.amount_paid / 100 : null;
      await db
        .prepare(
          "UPDATE subscriptions_orders SET status = 'active', provider_order_id = ?, provider_subscription_id = ?, provider_customer_id = ?, period_start = ?, period_end = ?, amount_usd = ?, updated_at = ? WHERE id = ?",
        )
        .bind(obj.order?.id ?? null, obj.subscription?.id ?? null, obj.customer?.id ?? null, now, periodEnd, amount, now, order.id)
        .run();
    }
  } else if (type === "subscription.active" || type === "subscription.paid" || type === "subscription.trialing") {
    const order = await findOrderForSubscription(db, obj);
    if (order) {
      const periodEnd = parseDate(obj.current_period_end_date) ?? now + 31 * 24 * 3600 * 1000;
      await db
        .prepare("UPDATE subscriptions_orders SET status = 'active', period_start = ?, period_end = ?, updated_at = ? WHERE id = ?")
        .bind(now, periodEnd, now, order.id)
        .run();
    }
  } else if (type === "subscription.expired" || type === "subscription.paused" || type === "subscription.unpaid") {
    const order = await findOrderForSubscription(db, obj);
    if (order) {
      await db.prepare("UPDATE subscriptions_orders SET status = 'ended', updated_at = ? WHERE id = ?").bind(now, order.id).run();
    }
  } else if (type === "subscription.canceled" || type === "subscription.scheduled_cancel") {
    // Cancellation keeps the plan until the end of the period already paid
    // for; the status only flips when the period ends (expired) or a renewal
    // never arrives.
    const order = await findOrderForSubscription(db, obj);
    if (order) {
      await db.prepare("UPDATE subscriptions_orders SET updated_at = ? WHERE id = ?").bind(now, order.id).run();
    }
  } else if (type === "refund.created") {
    const order = obj.order?.id
      ? await db.prepare("SELECT * FROM subscriptions_orders WHERE provider_order_id = ? LIMIT 1").bind(obj.order.id).first()
      : await findOrderForSubscription(db, obj.subscription ?? obj);
    if (order) {
      await db
        .prepare("UPDATE subscriptions_orders SET status = 'refunded', period_end = ?, updated_at = ? WHERE id = ?")
        .bind(now, now, order.id)
        .run();
    }
  }
  return json(request, 200, { received: true });
}

/** Creem's moderation screen for user prompts (required for gen-AI products).
 *  Returns "allow", "flag", "deny" or "error" (fail closed upstream). */
export async function moderatePrompt(env, prompt, externalId) {
  const key = env.PAYMENT_API_KEY;
  if (!key) return "allow"; // billing not connected: no moderation service to consult
  try {
    const res = await creemFetch(
      env,
      "/v1/moderation/prompt",
      { method: "POST", body: JSON.stringify({ prompt, external_id: externalId }) },
      8_000,
    );
    if (!res.ok) return "error";
    const data = await res.json().catch(() => null);
    const decision = data?.decision ?? "error";
    return decision === "allow" || decision === "flag" || decision === "deny" ? decision : "error";
  } catch {
    return "error";
  }
}
