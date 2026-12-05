import { shieldUsage } from "../../../../lib/shield-account";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  try {
    return Response.json(await shieldUsage(request.headers), { headers });
  } catch {
    return Response.json({ error: "Monthly usage is temporarily unavailable." }, { status: 502, headers });
  }
}
