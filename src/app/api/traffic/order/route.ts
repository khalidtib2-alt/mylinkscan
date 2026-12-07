import { randomUUID } from "node:crypto";
import { siteUrl } from "../../../site";
import { createCreemCheckout, creemApiBase } from "../../../../lib/creem-checkout";
import { validPaymentWallet, verifyTronTransfer } from "../../../../lib/pro-orders";
import { findTrafficOrder, notifyTrafficOrder, trafficDb, trafficOrderInput, trafficProduct, updateTrafficOrder, type TrafficOrder } from "../../../../lib/traffic-orders";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const input = trafficOrderInput(body);
  if (!input) return Response.json({ error: "Enter a public destination URL, GEO preference, and valid contact email." }, { status: 400 });
  if (body.method !== "creem" && body.method !== "crypto_tron") return Response.json({ error: "Choose card or USDT TRC-20." }, { status: 400 });
  if (!process.env.RESEND_API_KEY?.trim()) return Response.json({ error: "Traffic orders are temporarily unavailable." }, { status: 503 });

  try {
    const id = randomUUID();
    if (body.method === "creem") {
      const key = process.env.CREEM_API_KEY?.trim();
      const product = trafficProduct(input.package);
      if (!key || !product || !process.env.CREEM_WEBHOOK_SECRET?.trim()) {
        return Response.json({ error: "Card checkout is unavailable for this package." }, { status: 503 });
      }
      const productResponse = await fetch(creemApiBase() + "/v1/products?" + new URLSearchParams({ product_id: product }), {
        headers: { "x-api-key": key }, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000),
      });
      if (!productResponse.ok) throw new Error("Creem product lookup failed");
      const configured = await productResponse.json();
      if (configured.id !== product || configured.billing_type !== "onetime" ||
        configured.currency?.toUpperCase() !== "USD" || configured.price !== input.amount_usd * 100) {
        return Response.json({ error: "The card product is unavailable at this package price." }, { status: 503 });
      }
      const row = await trafficDb(undefined, { method: "POST", body: JSON.stringify({
        ...input, id, payment_method: "creem", status: "awaiting_payment", creem_product_id: product,
      }) });
      if (!row.ok) throw new Error("Traffic order creation failed");
      const checkout = await createCreemCheckout(key, {
        product_id: product, request_id: id, customer: { email: input.contact_email },
        metadata: { traffic_order_id: id },
        success_url: new URL("/traffic?checkout=returned", siteUrl).href,
      });
      if (!checkout.id || !await updateTrafficOrder(id, { creem_checkout_id: checkout.id }, "awaiting_payment")) {
        throw new Error("Could not associate the Creem checkout");
      }
      return Response.json({ checkoutUrl: checkout.url });
    }

    const wallet = process.env.NEXT_PUBLIC_CRYPTO_TRON_ADDRESS?.trim();
    if (!wallet || !validPaymentWallet("tron", wallet)) return Response.json({ error: "A verified Tron wallet is unavailable." }, { status: 503 });
    const hash = typeof body.txHash === "string" ? body.txHash.trim().toLowerCase() : "";
    if (!/^[a-f0-9]{64}$/.test(hash)) return Response.json({ error: "Enter a valid Tron transaction hash." }, { status: 400 });
    let order = await findTrafficOrder("tx_hash", hash);
    if (order && (order.package !== input.package || order.contact_email !== input.contact_email ||
      order.destination_url !== input.destination_url || order.geo_preference !== input.geo_preference)) {
      return Response.json({ error: "This transaction is already associated with an order." }, { status: 409 });
    }
    if (!order || order.status === "pending_review") {
      const verification = await verifyTronTransfer(hash, "USDT", wallet, input.amount_usd);
      if (verification.status === "invalid" && !order) return Response.json({ error: verification.reason }, { status: 422 });
      const change: Partial<TrafficOrder> = verification.status === "verified"
        ? { status: "paid", payment_note: "USDT TRC-20 payment verified." }
        : { status: verification.status === "pending" ? "pending_review" : "rejected", payment_note: verification.reason };
      if (!order) {
        const response = await trafficDb(undefined, { method: "POST", body: JSON.stringify({
          ...input, ...change, id, payment_method: "crypto_tron", tx_hash: hash,
        }) });
        if (response.status === 409) return Response.json({ error: "This transaction is already associated with an order. Retry with the original details if you just submitted it." }, { status: 409 });
        if (!response.ok) throw new Error("Traffic order creation failed");
        [order] = await response.json();
      } else if (change.status !== "pending_review") {
        order = await updateTrafficOrder(order.id, { ...change, notified_at: null }, "pending_review") ??
          await findTrafficOrder("id", order.id);
      }
    }
    if (!order) throw new Error("Traffic order missing");
    await notifyTrafficOrder(order);
    if (order.status === "rejected") return Response.json({ error: order.payment_note || "Transaction could not be verified." }, { status: 422 });
    return Response.json({ orderId: order.id, status: order.status, message: order.status === "paid"
      ? "Payment verified. Your order has been sent to the fulfillment team."
      : "Order saved for review. You can resubmit the same transaction hash to check confirmation." });
  } catch {
    return Response.json({ error: "Could not complete the request. Retry with the same details if you already paid." }, { status: 502 });
  }
}

