import { isPaidShieldPlan, paidShieldPlans, type PaidShieldPlan } from "./shield-plans";

function productIds(): Record<PaidShieldPlan, string | undefined> {
  return {
    starter: process.env.CREEM_PRODUCT_ID_STARTER?.trim(),
    pro: process.env.CREEM_PRODUCT_ID_PRO?.trim() || process.env.CREEM_PRODUCT_ID?.trim(),
    agency: process.env.CREEM_PRODUCT_ID_AGENCY?.trim(),
  };
}

export function checkoutProduct(plan: PaidShieldPlan) {
  const products = productIds();
  return products[plan] || (!products.starter && !products.agency ? products.pro : undefined);
}

export function creemPlan(product: unknown, metadata: unknown): PaidShieldPlan | undefined {
  const id = typeof product === "string" ? product : (product as { id?: unknown } | null)?.id;
  const requested = (metadata as { shield_plan?: unknown } | null)?.shield_plan;
  if (id && isPaidShieldPlan(requested) && checkoutProduct(requested) === id) return requested;
  const products = productIds();
  return id ? paidShieldPlans.find((plan) => products[plan] === id) : undefined;
}
