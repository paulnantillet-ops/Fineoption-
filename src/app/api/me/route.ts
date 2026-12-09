import { getUser } from "@/lib/auth";
import { failure, json } from "@/lib/http";
import { getUsage } from "@/lib/quota";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Formule et recherches restantes de la personne connectée. */
export async function GET(request: Request) {
  try {
    const user = await getUser(request);
    if (!user) return json({ error: "auth" }, 401);
    return json({ usage: await getUsage(user) });
  } catch (error) {
    return failure(error);
  }
}
