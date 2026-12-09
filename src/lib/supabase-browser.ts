import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** Vrai quand les clés publiques de Supabase sont renseignées. Identique côté serveur et navigateur. */
export const authConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

let client: SupabaseClient | null = null;

/** Client Supabase du navigateur (à n'appeler que dans le navigateur). */
export function getSupabase(): SupabaseClient | null {
  if (!authConfigured || typeof window === "undefined") return null;
  client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return client;
}
