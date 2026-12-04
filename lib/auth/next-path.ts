/** Where to go after signing in. Only same-site paths are allowed (no open redirects). */
export function safeNextPath(raw: string | null | undefined, fallback = "/"): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return fallback;
  if (/^\/(login|auth)(\/|$|\?)/.test(raw)) return fallback;
  return raw;
}

export const NEXT_COOKIE = "sw_next";

/** Remembers where to go once the emailed link is opened (read by /auth/confirm). */
export function rememberNextPath(next: string) {
  document.cookie = `${NEXT_COOKIE}=${encodeURIComponent(next)}; path=/; max-age=3600; samesite=lax`;
}
