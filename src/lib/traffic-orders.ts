import { ordersConfig } from "./pro-orders";
import { isTrafficPackage, trafficPackages, type TrafficPackage } from "./traffic-packages";

export function trafficProduct(id: TrafficPackage) {
  return {
    starter: process.env.CREEM_TRAFFIC_PRODUCT_STARTER,
    tier1: process.env.CREEM_TRAFFIC_PRODUCT_TIER1,
    scale: process.env.CREEM_TRAFFIC_PRODUCT_SCALE,
  }[id]?.trim();
}

export function trafficOrderInput(body: Record<string, unknown> | null) {
  const pack = body?.package;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const geo = typeof body?.geo === "string" ? body.geo.trim() : "";
  const destination = typeof body?.destination === "string" ? body.destination.trim() : "";
  if (!isTrafficPackage(pack) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
    !geo || geo.length > 160 || !destination || destination.length > 2048) return null;
  try {
    const url = new URL(destination);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || !url.hostname.includes(".") ||
      /^(?:\d+\.){3}\d+$/.test(url.hostname) || /\.(?:localhost|local|internal)\.?$/i.test(url.hostname)) return null;
    return { package: pack, contact_email: email, geo_preference: geo, destination_url: url.href, amount_usd: trafficPackages[pack].price };
  } catch {
    return null;
  }
}

export type TrafficOrder = NonNullable<ReturnType<typeof trafficOrderInput>> & {
  id: string;
  payment_method: "creem" | "crypto_tron";
  status: "awaiting_payment" | "pending_review" | "paid" | "rejected";
  creem_product_id?: string;
  creem_checkout_id?: string;
  tx_hash?: string;
  payment_note?: string;
  notified_at?: string | null;
};

export async function trafficDb(query = new URLSearchParams(), init: RequestInit = {}) {
  const { url, headers } = ordersConfig();
  return fetch(url + "/rest/v1/traffic_orders?" + query, {
    ...init,
    headers: { ...headers, "Content-Type": "application/json", Prefer: "return=representation" },
    cache: "no-store",
    signal: AbortSignal.timeout(7000),
  });
}

export async function findTrafficOrder(field: "id" | "tx_hash", value: string): Promise<TrafficOrder | undefined> {
  const response = await trafficDb(new URLSearchParams({ [field]: "eq." + value, limit: "1" }));
  if (!response.ok) throw new Error("Traffic order unavailable");
  return (await response.json())[0];
}

export async function updateTrafficOrder(id: string, fields: Partial<TrafficOrder>, status?: TrafficOrder["status"]): Promise<TrafficOrder | undefined> {
  const query = new URLSearchParams({ id: "eq." + id, ...(status && { status: "eq." + status }) });
  const response = await trafficDb(query, { method: "PATCH", body: JSON.stringify(fields) });
  if (!response.ok) throw new Error("Traffic order update failed");
  return (await response.json())[0];
}

export async function notifyTrafficOrder(order: TrafficOrder) {
  if (order.notified_at || (order.status !== "paid" && order.status !== "pending_review")) return;
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) throw new Error("Traffic notification is unavailable");
  const pack = trafficPackages[order.package];
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json", "Idempotency-Key": "traffic/" + order.id + "/" + order.status },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL?.trim() || "MyLinkscan <noreply@mylinkscan.com>",
      to: [process.env.TRAFFIC_ORDERS_EMAIL?.trim() || process.env.RESEND_REPLY_TO?.trim() || "support.mylinkscan@gmail.com"],
      reply_to: order.contact_email,
      subject: order.status === "paid" ? "Paid traffic order — " + pack.name : "Traffic payment needs review — " + pack.name,
      text: [
        "Order: " + order.id, "Package: " + pack.name + " (" + pack.clicks + " clicks, $" + order.amount_usd + ")",
        "Destination: " + order.destination_url, "GEO preference: " + order.geo_preference,
        "Buyer: " + order.contact_email, "Payment: " + order.payment_method,
        order.tx_hash && "Transaction: " + order.tx_hash, order.payment_note,
      ].filter(Boolean).join("\n"),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Traffic notification failed");
  await updateTrafficOrder(order.id, { notified_at: new Date().toISOString() }, order.status);
}

export async function completeTrafficCheckout(obj: any) {
  const id = obj.metadata?.traffic_order_id;
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Invalid traffic order reference");
  const order = await findTrafficOrder("id", id);
  const product = typeof obj.product === "string" ? obj.product : obj.product?.id;
  if (!order || order.payment_method !== "creem" || obj.id !== order.creem_checkout_id ||
    product !== order.creem_product_id || obj.subscription || obj.order?.status !== "paid" ||
    obj.order?.amount !== order.amount_usd * 100 || obj.order?.currency?.toUpperCase() !== "USD") {
    throw new Error("Creem checkout does not match the traffic order");
  }
  const paid = order.status === "paid" ? order : await updateTrafficOrder(id, { status: "paid" }, "awaiting_payment") ??
    await findTrafficOrder("id", id);
  if (!paid || paid.status !== "paid") throw new Error("Traffic order cannot be marked paid");
  await notifyTrafficOrder(paid);
}
