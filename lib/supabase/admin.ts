import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { normalizeSupabaseUrl } from "@/lib/supabase/env";

/**
 * The service-role client. It bypasses Row Level Security, so it is used only in
 * server code for two jobs: counting anonymous chat trials and deleting an
 * account. Never import this from a client component.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  const url = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
