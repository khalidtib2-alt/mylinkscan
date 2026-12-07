import { createCreemCheckout } from "../../../../lib/creem-checkout";
import { checkoutProduct } from "../../../../lib/creem-plans";
import { isPaidShieldPlan } from "../../../../lib/shield-plans";
import { siteUrl } from "../../../site";

export async function POST(request: Request) {
  const { plan } = await request.json().catch(() => ({})) ?? {};
  if (!isPaidShieldPlan(plan)) return Response.json({ error: "Choose Starter, Pro, or Agency." }, { status: 400 });

  const product = checkoutProduct(plan);
  const key = process.env.CREEM_API_KEY?.trim();
  if (plan === "pro" && !product && process.env.NEXT_PUBLIC_PRO_CHECKOUT_URL) {
    return Response.json({ checkoutUrl: process.env.NEXT_PUBLIC_PRO_CHECKOUT_URL });
  }
  if (!product || !key) return Response.json({ error: "Checkout is unavailable for this plan." }, { status: 503 });

  try {
    const checkout = await createCreemCheckout(key, {
      product_id: product,
      success_url: new URL("/shield-links?checkout=complete", siteUrl).href,
      metadata: { shield_plan: plan },
    });
    return Response.json({ checkoutUrl: checkout.url });
  } catch {
    return Response.json({ error: "Could not start Creem checkout. Try again shortly." }, { status: 502 });
  }
}
