import type { User } from "@supabase/supabase-js";
import { config } from "./config";
import type { SearchRequest, Usage } from "./schema";
import { supabaseAdmin } from "./supabase-admin";

export type Profile = {
  plan: "free" | "plus";
  stripe_customer_id: string | null;
  subscription_status: string | null;
};

/** Lit le profil, et le crée s'il manque (compte créé avant l'installation de la base). */
export async function getProfile(user: User): Promise<Profile> {
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("profiles")
    .select("plan, stripe_customer_id, subscription_status")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw error;
  if (data) {
    return {
      plan: data.plan === "plus" ? "plus" : "free",
      stripe_customer_id: data.stripe_customer_id ?? null,
      subscription_status: data.subscription_status ?? null,
    };
  }
  const { error: insertError } = await db
    .from("profiles")
    .upsert({ id: user.id, email: user.email ?? null }, { onConflict: "id", ignoreDuplicates: true });
  if (insertError) throw insertError;
  return { plan: "free", stripe_customer_id: null, subscription_status: null };
}

/** Début du mois en cours, en temps universel. */
export function monthStart(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}

/** Combien de recherches il reste ce mois-ci. */
export async function getUsage(user: User, profile?: Profile): Promise<Usage> {
  const p = profile ?? (await getProfile(user));
  const { count, error } = await supabaseAdmin()
    .from("searches")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", monthStart());
  if (error) throw error;
  const used = count ?? 0;
  const limit = p.plan === "plus" ? config.plusLimit : config.freeLimit;
  return { plan: p.plan, used, limit, remaining: Math.max(0, limit - used), email: user.email ?? null };
}

export async function recordSearch(userId: string, request: SearchRequest, webSearches: number) {
  const { error } = await supabaseAdmin().from("searches").insert({
    user_id: userId,
    besoin: request.besoin,
    budget: request.budget,
    ville: request.ville || null,
    web_searches: webSearches,
  });
  if (error) console.error("Enregistrement de la recherche impossible", error.message);
}
