import { renewDueSubscriptions } from "@/lib/billing";

export const runtime = "nodejs";
export const maxDuration = 300;

// Tâche quotidienne (voir vercel.json). Protégée par CRON_SECRET :
// Vercel envoie automatiquement « Authorization: Bearer <CRON_SECRET> ».
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Non autorisé", { status: 401 });
  }
  return Response.json(await renewDueSubscriptions());
}
