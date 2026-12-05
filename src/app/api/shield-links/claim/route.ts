import { shieldAccount } from "../../../../lib/shield-account";
import { shieldConfig, shieldSlug } from "../../../../lib/shield-links";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!Array.isArray(body?.links) || body.links.length > 100 || body.links.some((link: unknown) => {
    const item = link as { slug?: unknown; token?: unknown } | null;
    return typeof item?.slug !== "string" || !shieldSlug.test(item.slug) ||
      typeof item.token !== "string" || !/^[a-f0-9]{32}$/.test(item.token);
  })) return Response.json({ error: "Invalid Shield Links." }, { status: 400 });

  try {
    const account = await shieldAccount(request.headers);
    if (account.plan === "free") return Response.json({ error: "A paid Shield Links key is required." }, { status: 403 });
    const { url, headers } = shieldConfig();
    const response = await fetch(url + "/rest/v1/rpc/claim_shield_links", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ p_links: body.links, p_creator: account.owner, p_plan: account.plan }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error("Claim failed");
    return Response.json({ claimed: await response.json() });
  } catch {
    return Response.json({ error: "Could not move saved links to this key." }, { status: 502 });
  }
}
