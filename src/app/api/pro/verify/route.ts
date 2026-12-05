import { getShieldPlan } from "../../../../lib/pro-license";

export async function POST(request: Request) {
  const plan = await getShieldPlan(request.headers);
  const pro = plan !== "free";
  return Response.json({ pro, plan }, { status: pro ? 200 : 403, headers: { "Cache-Control": "no-store" } });
}
