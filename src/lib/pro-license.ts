import { createHash, timingSafeEqual } from "node:crypto";
import { getIssuedShieldPlan } from "./pro-orders";
import { type ShieldPlan } from "./shield-plans";
import { creemPlan } from "./creem-plans";

export async function getShieldPlan(headers: Headers): Promise<ShieldPlan> {
  const key = headers.get("x-pro-key")?.trim();
  if (!key || key.length > 256) return "free";
  const configured = process.env.PRO_MASTER_KEYS?.split(",").map((item) => item.trim()).filter(Boolean) ?? [];
  if (process.env.NODE_ENV !== "production") configured.push("MYLINKSCAN-PRO-DEMO-2026");
  const digest = (value: string) => createHash("sha256").update(value).digest();
  const candidate = digest(key);
  if (configured.some((value) => timingSafeEqual(candidate, digest(value)))) return "pro";
  if (key.startsWith("MLP.")) return (await getIssuedShieldPlan(key)) || "free";

  const creemApiKey = process.env.CREEM_API_KEY?.trim();
  if (creemApiKey) {
    try {
      const response = await fetch("https://api.creem.io/v1/licenses/validate", {
        method: "POST",
        headers: { "x-api-key": creemApiKey, "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
        signal: AbortSignal.timeout(4000),
        cache: "no-store",
        redirect: "error",
      });
      if (response.status === 200) {
        const result = await response.json();
        if (result?.status === "active") return creemPlan(result.product, null) || "pro";
      }
    } catch {
      // Try Gumroad if Creem is unavailable or does not recognize this key.
    }
  }

  const productId = process.env.GUMROAD_PRODUCT_ID?.trim();
  if (!productId) return "free";

  try {
    const response = await fetch("https://api.gumroad.com/v2/licenses/verify", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ product_id: productId, license_key: key, increment_uses_count: "false" }),
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
      redirect: "error",
    });
    if (response.status !== 200) return "free";
    const result = await response.json();
    const purchase = result?.purchase;
    const now = Date.now();
    return result?.success === true && purchase?.refunded !== true && purchase?.chargebacked !== true &&
      [purchase?.subscription_ended_at, purchase?.subscription_failed_at].every((date) =>
        date == null || (typeof date === "string" && Date.parse(date) >= now)) ? "pro" : "free";
  } catch {
    return "free";
  }
}

export async function verifyProKey(headers: Headers): Promise<boolean> {
  return (await getShieldPlan(headers)) !== "free";
}
