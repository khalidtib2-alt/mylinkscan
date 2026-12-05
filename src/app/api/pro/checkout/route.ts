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
    const base = process.env.CREEM_TEST_MODE === "true" ? "https://test-api.creem.io" : "https://api.creem.io";
    const response = await fetch(base + "/v1/checkouts", {
      method: "POST",
      headers: { "x-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        product_id: product,
        success_url: new URL("/shield-links?checkout=complete", siteUrl).href,
        metadata: { shield_plan: plan },
      }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error("Checkout failed");
    const data = await response.json();
    const checkoutUrl = new URL(data.checkout_url);
    if (checkoutUrl.protocol !== "https:" || checkoutUrl.username || checkoutUrl.password ||
      !["creem.io", "www.creem.io", "checkout.creem.io", "test-checkout.creem.io"].includes(checkoutUrl.hostname)) {
      throw new Error("Invalid checkout URL");
    }
    return Response.json({ checkoutUrl: checkoutUrl.href });
  } catch {
    return Response.json({ error: "Could not start Creem checkout. Try again shortly." }, { status: 502 });
  }
}
