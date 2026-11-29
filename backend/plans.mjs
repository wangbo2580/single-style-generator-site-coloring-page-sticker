// The single source of the sold entitlements, shared by the Worker and the
// pricing page: one tier, one fact, one place.
import plansData from "./plans.json";

export const PLANS = plansData;

export function planById(id) {
  return PLANS.plans.find((p) => p.id === id) ?? null;
}

export function tierOfPlanId(planId) {
  return typeof planId === "string" && planId ? planId.split("_")[0] : "free";
}

/** Monthly cloud generations a tier may draw. */
export function tierLimit(tier) {
  return planById(tier)?.cloud_generations_per_month ?? 0;
}

// Creem product external ids: stable across the test and live stores, so
// "Catalog as code" upserts resolve to one product per tier per store.
const PRODUCT_EXTERNAL_IDS = {
  starter: "cpg-starter-monthly",
  starter_yearly: "cpg-starter-yearly",
  seller: "cpg-seller-monthly",
  seller_yearly: "cpg-seller-yearly",
};

export function productExternalId(planId) {
  return PRODUCT_EXTERNAL_IDS[planId] ?? null;
}
