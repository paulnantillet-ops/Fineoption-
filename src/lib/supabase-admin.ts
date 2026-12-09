import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { ConfigError } from "./config";

let admin: SupabaseClient | null = null;

/** Client Supabase côté serveur, avec la clé secrète. À n'utiliser que dans les routes /api. */
export function supabaseAdmin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new ConfigError("supabase");
  admin ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return admin;
}
