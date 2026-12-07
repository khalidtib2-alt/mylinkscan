import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { expirationForPlan, makeProLicense, ordersConfig, sha256 } from "../../../../lib/pro-orders";

import { checkoutProduct, creemPlan } from "../../../../lib/creem-plans";
import { isPaidShieldPlan, type PaidShieldPlan } from "../../../../lib/shield-plans";
import { sendProLicenseEmail } from "../../../../lib/pro-email";
import { completeTrafficCheckout } from "../../../../lib/traffic-orders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const raw = await request.text();
  const secret = process.env.CREEM_WEBHOOK_SECRET;
  if (secret) {
    const signature = request.headers.get("creem-signature") || request.headers.get("x-creem-signature") || "";
    const normalized = signature.replace(/^sha256=/i, "");
    if (!/^[a-f0-9]{64}$/i.test(normalized)) return new Response("Invalid signature", { status: 401 });
    const expected = createHmac("sha256", secret).update(raw).digest();
    if (!timingSafeEqual(expected, Buffer.from(normalized, "hex"))) return new Response("Invalid signature", { status: 401 });
  } else if (process.env.NODE_ENV === "production") {
    return new Response("Webhook authentication is not configured", { status: 503 });
  }

  let event: any;
  try { event = JSON.parse(raw); } catch { return new Response("Invalid JSON", { status: 400 }); }
  const eventId = typeof event?.id === "string" ? event.id : "";
  const eventType = typeof event?.eventType === "string" ? event.eventType : "";
  if (!eventId || !eventType || !event?.object || eventId.length > 200) return new Response("Invalid event", { status: 400 });

  let config: ReturnType<typeof ordersConfig>;
  try { config = ordersConfig(); } catch { return new Response("Storage unavailable", { status: 503 }); }
  const claim = await fetch(`${config.url}/rest/v1/pro_webhook_events`, {
    method: "POST", headers: { ...config.headers, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ event_id: eventId, event_type: eventType }), cache: "no-store",
  }).catch(() => null);
  if (!claim) return new Response("Storage unavailable", { status: 503 });
  if (claim.status === 409) return NextResponse.json({ received: true, duplicate: true });
  if (!claim.ok) return new Response("Event could not be recorded", { status: 503 });

  try {
    await handleCreemEvent(config.url, config.headers, event);
    return NextResponse.json({ received: true });
  } catch {
    await fetch(`${config.url}/rest/v1/pro_webhook_events?event_id=eq.${encodeURIComponent(eventId)}`, { method: "DELETE", headers: config.headers, cache: "no-store" }).catch(() => null);
    return new Response("Event processing failed", { status: 500 });
  }
}

async function handleCreemEvent(url: string, headers: Record<string, string>, event: any) {
  const obj = event.object;
  if (event.eventType === "checkout.completed") {
    if (obj.metadata?.traffic_order_id) return completeTrafficCheckout(obj);
    if (obj.subscription) {
      const subscription = {
        ...obj.subscription,
        id: typeof obj.subscription === "string" ? obj.subscription : obj.subscription.id,
        customer: obj.customer || obj.subscription.customer,
        product: obj.product || obj.subscription.product,
        metadata: obj.metadata || obj.subscription.metadata,
      };
      await syncSubscription(url, headers, subscription);
    } else {
      const order = await createCardOrder(url, headers, event, obj, null, creemPlan(obj.product, obj.metadata) || "pro");
      await deliverLicense(order);
    }
    return;
  }
  if (event.eventType === "subscription.paid") {
    await syncSubscription(url, headers, obj, event);
    return;
  }
  if (["subscription.active", "subscription.update", "subscription.trialing"].includes(event.eventType)) {
    const status = obj.status || (event.eventType === "subscription.trialing" ? "trialing" : "active");
    if (["active", "trialing", "scheduled_cancel"].includes(status)) {
      await syncSubscription(url, headers, { ...obj, status });
    } else {
      await upsertSubscription(url, headers, obj, null);
    }
    return;
  }
  if (["subscription.canceled", "subscription.expired", "subscription.paused"].includes(event.eventType)) {
    const subscriptionStatus = event.eventType === "subscription.canceled" ? "canceled" : event.eventType === "subscription.expired" ? "expired" : "paused";
    const periodEnd = parseDate(obj.current_period_end_date);
    if (typeof obj.id !== "string") throw new Error("Subscription ID missing");
    await patch(url, headers, `pro_subscriptions?creem_subscription_id=eq.${encodeURIComponent(obj.id)}`, {
      status: subscriptionStatus, ...(periodEnd && { current_period_end: periodEnd }),
    });
    const query = new URLSearchParams({ creem_subscription_id: `eq.${obj.id}`, select: "id,expires_at", order: "created_at.desc", limit: "1" });
    const response = await fetch(`${url}/rest/v1/pro_orders?${query}`, { headers, cache: "no-store" });
    if (!response.ok) throw new Error("Subscription order lookup failed");
    const [order] = await response.json();
    if (order) {
      const periodEnd = parseDate(obj.current_period_end_date) || (typeof order.expires_at === "string" ? order.expires_at : null);
      const status = event.eventType === "subscription.paused" ? "revoked" : event.eventType === "subscription.canceled" && periodEnd && Date.parse(periodEnd) > Date.now() ? "active" : "expired";
      await patch(url, headers, `pro_orders?id=eq.${encodeURIComponent(order.id)}`, { status, expires_at: periodEnd, review_note: `Creem ${event.eventType} event received.` });
    }
    return;
  }
  if (["refund.created", "dispute.created"].includes(event.eventType)) {
    const transactionId = obj.transaction?.id || obj.last_transaction_id;
    if (transactionId) {
      const path = `pro_orders?creem_transaction_id=eq.${encodeURIComponent(transactionId)}`;
      const response = await fetch(`${url}/rest/v1/${path}&select=id,creem_subscription_id`, { headers, cache: "no-store" });
      if (!response.ok) throw new Error("Payment lookup failed");
      const [order] = await response.json();
      await patch(url, headers, path, { status: "revoked", review_note: `Creem ${event.eventType} event received.` });
      if (order?.creem_subscription_id) {
        await patch(url, headers, `pro_subscriptions?latest_order_id=eq.${encodeURIComponent(order.id)}`, { status: "revoked" });
      }
    }
  }
}

async function syncSubscription(url: string, headers: Record<string, string>, subscription: any, event?: any) {
  if (!subscription.id) throw new Error("Subscription ID missing");
  const query = new URLSearchParams({
    creem_subscription_id: "eq." + subscription.id,
    select: "shield_plan,license_key,license_hash,customer_email,creem_customer_id,current_period_end",
    limit: "1",
  });
  const response = await fetch(url + "/rest/v1/pro_subscriptions?" + query, { headers, cache: "no-store" });
  if (!response.ok) throw new Error("Could not load Creem entitlement");
  const [existing] = await response.json();
  const previous = isPaidShieldPlan(existing?.shield_plan) ? existing.shield_plan : undefined;
  const product = subscription.product;
  const productId = typeof product === "string" ? product : product?.id;
  const inferred = creemPlan(product, subscription.metadata);
  const tier = !subscription.metadata?.shield_plan && previous && (!productId || checkoutProduct(previous) === productId)
    ? previous : inferred || previous || "pro";
  const customer = typeof subscription.customer === "string" ? { id: subscription.customer } : subscription.customer;
  const email = customer?.email || existing?.customer_email;
  if (!email) throw new Error("Customer email missing");
  const period = String(product?.billing_period || "").includes("year") ? "year" : "month";
  const expiresAt = parseDate(subscription.current_period_end_date) || existing?.current_period_end || expirationForPlan(period);
  const details = { ...subscription, customer: { ...customer, id: customer?.id || existing?.creem_customer_id, email }, current_period_end_date: expiresAt };
  let license = existing?.license_key && existing?.license_hash ? { key: existing.license_key, hash: existing.license_hash } : null;
  if (!license) {
    try { license = makeProLicense("subscription:" + subscription.id, expiresAt); } catch { /* Admin issuance remains available. */ }
  }
  const order = event ? await createCardOrder(url, headers, event, details, details, tier, license) : null;
  await upsertSubscription(url, headers, details, order?.id ?? null, license?.key, license?.hash, tier);
  if (license && !existing?.license_key) await deliverLicense({ customer_email: email, shield_plan: tier, expires_at: expiresAt, license_key: license.key });
}

async function deliverLicense(order: { customer_email?: string; license_key?: string | null; expires_at?: string; shield_plan?: PaidShieldPlan } | null) {
  if (!order?.customer_email || !order.license_key || !order.expires_at) return;
  await sendProLicenseEmail({
    email: order.customer_email, licenseKey: order.license_key, plan: order.shield_plan || "pro",
    expiresAt: order.expires_at, idempotencyKey: "creem-license/" + sha256(order.license_key),
  });
}

async function createCardOrder(url: string, headers: Record<string, string>, event: any, obj: any, subscription: any,
  tier: PaidShieldPlan, subscriptionLicense?: { key: string; hash: string } | null) {
  const email = obj.customer?.email || subscription?.customer?.email;
  if (typeof email !== "string" || !email.includes("@")) throw new Error("Customer email missing");
  const product = obj.product || subscription?.product || {};
  const period = String(product.billing_period || "").toLowerCase();
  const plan = period.includes("year") ? "year" : "month";
  const currency = String(product.currency || obj.currency || "USD").toUpperCase();
  const rawAmount = Number(obj.amount_paid ?? obj.amount ?? product.price ?? 0);
  const amount = Number.isFinite(rawAmount) ? rawAmount / 100 : 0;
  const id = randomUUID();
  const expiresAt = parseDate(subscription?.current_period_end_date || obj.current_period_end_date) || expirationForPlan(plan);
  let license = subscriptionLicense;
  if (!subscription) {
    try { license = makeProLicense(id, expiresAt); } catch { /* Admin issuance remains available. */ }
  }
  const row = {
    id, customer_email: email.toLowerCase(), payment_method: "creem", amount_usd: currency === "USD" ? amount : 0,
    currency, plan, shield_plan: tier, creem_order_id: obj.order?.id || (!subscription ? obj.id : null) || null, creem_event_id: event.id,
    creem_transaction_id: obj.last_transaction_id || obj.transaction?.id || null,
    creem_subscription_id: subscription?.id || obj.subscription?.id || null,
    creem_customer_id: obj.customer?.id || subscription?.customer?.id || null,
    status: license ? "active" : "pending_review", expires_at: expiresAt, license_key: license?.key ?? null,
    license_hash: license?.hash ?? null, review_note: license ? null : "Paid by Creem; administrator must issue license key.",
  };
  const response = await fetch(`${url}/rest/v1/pro_orders`, { method: "POST", headers: { ...headers, "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify(row), cache: "no-store" });
  if (response.status === 409) {
    const lookupField = row.creem_transaction_id ? "creem_transaction_id" : row.creem_order_id ? "creem_order_id" : "creem_event_id";
    const lookupValue = row.creem_transaction_id || row.creem_order_id || event.id;
    const query = new URLSearchParams({ [lookupField]: `eq.${lookupValue}`, select: "id,customer_email,license_key,expires_at,shield_plan", limit: "1" });
    const lookup = await fetch(`${url}/rest/v1/pro_orders?${query}`, { headers, cache: "no-store" });
    if (!lookup.ok) throw new Error("Could not find duplicate card payment");
    return (await lookup.json())?.[0] ?? null;
  }
  if (!response.ok) throw new Error("Could not save Creem order");
  return (await response.json())?.[0] ?? row;
}

async function upsertSubscription(url: string, headers: Record<string, string>, subscription: any, orderId: string | null, licenseKey?: string | null, licenseHash?: string | null, tier?: PaidShieldPlan) {
  const id = typeof subscription?.id === "string" ? subscription.id : "";
  const email = subscription?.customer?.email;
  if (!id || typeof email !== "string") return;
  const query = new URLSearchParams({ on_conflict: "creem_subscription_id" });
  const result = await fetch(`${url}/rest/v1/pro_subscriptions?${query}`, {
    method: "POST", headers: { ...headers, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ creem_subscription_id: id, creem_customer_id: subscription.customer?.id || null, customer_email: email.toLowerCase(), status: subscription.status || "active", ...(subscription.current_period_end_date && { current_period_end: parseDate(subscription.current_period_end_date) }), ...(tier && { shield_plan: tier }), ...(orderId && { latest_order_id: orderId }), ...(licenseKey && licenseHash && { license_key: licenseKey, license_hash: licenseHash }), updated_at: new Date().toISOString() }), cache: "no-store",
  });
  if (!result.ok) throw new Error("Could not sync Creem subscription");
}

async function patch(url: string, headers: Record<string, string>, path: string, body: Record<string, unknown>) {
  const response = await fetch(`${url}/rest/v1/${path}`, { method: "PATCH", headers: { ...headers, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ ...body, updated_at: new Date().toISOString() }), cache: "no-store" });
  if (!response.ok) throw new Error("Could not update payment record");
}

function parseDate(value: unknown) {
  if (typeof value !== "string" || !value) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
}
