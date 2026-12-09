import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getPlan } from "@/lib/plans";
import { appUrl } from "@/lib/billing";

// Formulaire du compte : résilier, reprendre, changer d'offre au prochain renouvellement.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.redirect(new URL("/connexion", appUrl()), 303);
  const form = await req.formData();
  const action = String(form.get("action"));
  const back = Response.redirect(new URL("/compte", appUrl()), 303);
  if (user.subscriptionStatus !== "active" && user.subscriptionStatus !== "past_due") return back;

  if (action === "cancel") {
    await db.user.update({ where: { id: user.id }, data: { cancelAtPeriodEnd: true } });
  } else if (action === "resume") {
    await db.user.update({ where: { id: user.id }, data: { cancelAtPeriodEnd: false } });
  } else if (action === "change") {
    const plan = getPlan(String(form.get("plan")));
    if (plan) await db.user.update({ where: { id: user.id }, data: { nextPlan: plan.id === user.plan ? null : plan.id } });
  }
  return back;
}
