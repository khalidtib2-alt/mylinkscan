import { verifyAdminPassword } from "../../../../lib/admin-auth";
import { controlPost } from "../../../../lib/control-test";

export async function GET(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!verifyAdminPassword(token)) return new Response(null, { status: 401 });
  const result = await controlPost("rpc/control_test_summary", {});
  if (!result?.ok) return new Response(null, { status: 503 });
  return Response.json(await result.json(), { headers: { "Cache-Control": "private, no-store" } });
}
