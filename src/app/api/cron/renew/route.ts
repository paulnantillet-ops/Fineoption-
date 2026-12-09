import { renewDueSubscriptions } from "@/lib/billing";
import { failure, json } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Renouvellements du jour (voir vercel.json). Protégé par CRON_SECRET :
 * Vercel envoie tout seul « Authorization: Bearer <CRON_SECRET> ».
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return json({ error: "auth" }, 401);
  try {
    return json(await renewDueSubscriptions());
  } catch (error) {
    return failure(error);
  }
}
