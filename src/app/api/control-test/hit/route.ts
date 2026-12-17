import { requestHasSameOrigin } from "../../../../lib/admin-auth";
import { controlPost } from "../../../../lib/control-test";

export async function POST(request: Request) {
  if (!requestHasSameOrigin(request)) return new Response(null, { status: 403 });
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return new Response(null, { status: 415 });
  if (Number(request.headers.get("content-length")) > 8192)
    return new Response(null, { status: 413 });

  const data = await request.json().catch(() => null);
  const field = (key: string) => typeof data?.[key] === "string" ? data[key].trim() : "";
  const impressionid = field("impressionid");
  const batch = field("batch") || "unassigned";
  const zone_id = field("zone_id") || field("s1") || null;
  if (!impressionid || impressionid.length > 512 || batch.length > 128 || (zone_id && zone_id.length > 128))
    return new Response(null, { status: 400 });

  const result = await controlPost("control_test_hits?on_conflict=impressionid", {
    impressionid, batch, zone_id,
    user_agent: request.headers.get("user-agent")?.slice(0, 1024) ?? null,
  });
  return new Response(null, { status: result?.ok ? 204 : 503 });
}
