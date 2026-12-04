import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { NEXT_COOKIE, safeNextPath } from "@/lib/auth/next-path";
import { createSupabaseServer } from "@/lib/supabase/server";

const TYPES: EmailOtpType[] = ["email", "magiclink", "signup"];

/**
 * Where the magic link in the email lands. It exchanges the one-time token for a
 * session cookie, then sends the person on. It verifies the token hash directly
 * (not a PKCE code), so the link also works when opened in a different browser or
 * on a different device than the one that asked for it. A plain `?code=` link (what Supabase's
 * default email sends) is also accepted, for the browser that asked for it.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNextPath(
    searchParams.get("next") ?? request.cookies.get(NEXT_COOKIE)?.value,
  );

  const fail = () => NextResponse.redirect(new URL("/login?error=link", origin));

  const hasHash = !!tokenHash && !!type && TYPES.includes(type);
  if (!hasHash && !code) return fail();

  const supabase = await createSupabaseServer();
  if (!supabase) return fail();

  const { error } = hasHash
    ? await supabase.auth.verifyOtp({ type: type!, token_hash: tokenHash! })
    : await supabase.auth.exchangeCodeForSession(code!);
  if (error) return fail();

  // First time here? Ask who they are before anything else. If the profile cannot be read
  // (table not created yet, say), let them straight in: signing in must never break on this.
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("onboarded_at")
    .maybeSingle();
  const needsOnboarding = !profileError && !profile?.onboarded_at;
  const destination = needsOnboarding
    ? `/welcome${next === "/" ? "" : `?next=${encodeURIComponent(next)}`}`
    : next;

  const response = NextResponse.redirect(new URL(destination, origin));
  response.cookies.delete(NEXT_COOKIE);
  return response;
}
