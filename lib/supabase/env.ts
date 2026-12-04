/**
 * Supabase settings. Everything here is optional: with no project configured
 * the app runs in demo-only mode (no sign-in, data stays in the browser).
 *
 * NEXT_PUBLIC_* values must be read as a literal process.env.NAME so Next can
 * inline them into the browser bundle.
 */

/** Accepts a full URL or just the project ref (the part before .supabase.co). */
export function normalizeSupabaseUrl(raw: string | undefined): string | null {
  const value = raw?.trim().replace(/\/+$/, "");
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  return /^[a-z0-9]+$/i.test(value) ? `https://${value}.supabase.co` : null;
}

export function getSupabasePublicEnv(): { url: string; key: string } | null {
  const url = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  return url && key ? { url, key } : null;
}

export function isAuthEnabled(): boolean {
  return getSupabasePublicEnv() !== null;
}
