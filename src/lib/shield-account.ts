import { createHmac, createHash } from "node:crypto";
import net from "node:net";
import { getShieldPlan } from "./pro-license";
import { shieldConfig } from "./shield-links";
import { shieldPlans, type ShieldUsage } from "./shield-plans";

export async function shieldAccount(headers: Headers) {
  const plan = await getShieldPlan(headers);
  if (plan !== "free") {
    const key = headers.get("x-pro-key")!.trim();
    return { plan, owner: createHash("sha256").update("shield-license:" + key).digest("hex") };
  }
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
  const family = net.isIP(forwarded);
  const ip = family === 6 ? new URL("http://[" + forwarded + "]/").hostname : family === 4 ? forwarded : "unknown";
  // Preserve the identity used for existing anonymous links.
  const owner = createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY!).update(ip).digest("hex");
  return { plan, owner };
}

export async function shieldUsage(requestHeaders: Headers): Promise<ShieldUsage> {
  const { url, headers } = shieldConfig();
  const { plan, owner } = await shieldAccount(requestHeaders);
  const month = new Date().toISOString().slice(0, 7) + "-01";
  const query = new URLSearchParams({ owner_hash: "eq." + owner, month_start: "eq." + month, select: "protected_clicks", limit: "1" });
  const response = await fetch(url + "/rest/v1/shield_monthly_usage?" + query, { headers, cache: "no-store", signal: AbortSignal.timeout(4000) });
  if (!response.ok) throw new Error("Usage is unavailable");
  const [row] = await response.json();
  const used = Number(row?.protected_clicks ?? 0);
  const limit = shieldPlans[plan].monthlyClicks;
  return { plan, used, limit, atLimit: used >= limit };
}
