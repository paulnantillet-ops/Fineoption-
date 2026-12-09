import type { User } from "@supabase/supabase-js";
import { supabaseAdmin } from "./supabase-admin";

/** Retrouve la personne connectée grâce au jeton envoyé par le site, ou null. */
export async function getUser(request: Request): Promise<User | null> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return null;
  const { data, error } = await supabaseAdmin().auth.getUser(token);
  if (error || !data.user) return null;
  return data.user;
}
