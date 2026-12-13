import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { requireEnv } from "@/lib/env";

// The one door to the database. It uses the secret key, so it only ever runs on the server
// (the "server-only" import makes the build fail if a browser file tries to use it).
// Row Level Security has no public policies, so nothing else can reach the tables.
// Typed as a plain SupabaseClient: no generated table types yet, so any table name is accepted.
let client: SupabaseClient | undefined;

export function supabase() {
  client ??= createClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("SUPABASE_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}
