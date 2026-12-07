import { destroySession } from "@/lib/auth";
import { appUrl } from "@/lib/stripe";

export async function POST() {
  await destroySession();
  return Response.redirect(new URL("/", appUrl()), 303);
}
