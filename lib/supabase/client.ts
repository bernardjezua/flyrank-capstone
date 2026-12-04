import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import { getSupabasePublicEnv } from "@/lib/supabase/env";

let client: SupabaseClient | null | undefined;

/** The browser client, or null when Supabase is not configured. One per page. */
export function getSupabaseBrowser(): SupabaseClient | null {
  if (client !== undefined) return client;
  const env = getSupabasePublicEnv();
  client = env ? createBrowserClient(env.url, env.key) : null;
  return client;
}
