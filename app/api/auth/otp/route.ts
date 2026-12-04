import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { consumeOtp, OTP_WINDOW_SECONDS } from "@/lib/otp-limit";
import { createSupabaseServer } from "@/lib/supabase/server";

const bodySchema = z.object({
  email: z.email().max(254),
  mode: z.enum(["signin", "signup"]),
});

/**
 * Sends the magic-link email. It exists so the number of emails per address can be counted
 * on the server (5 per hour): sent straight from the browser, there would be nothing to count.
 * Answers: 200 sent; 400 bad body; 422 no such account (sign in only); 429 over the limit
 * (ours or Supabase's); 502 anything else; 503 sign-in is not configured.
 */
export async function POST(req: NextRequest) {
  const body = bodySchema.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const { email, mode } = body.data;

  const supabase = await createSupabaseServer();
  if (!supabase) return NextResponse.json({ error: "unavailable" }, { status: 503 });

  if (!(await consumeOtp(email))) {
    return NextResponse.json(
      { error: "limit" },
      { status: 429, headers: { "Retry-After": String(OTP_WINDOW_SECONDS) } },
    );
  }

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: mode === "signup",
      // Come back to the site the person is on, not the project's Site URL.
      emailRedirectTo: `${req.nextUrl.origin}/auth/confirm`,
    },
  });
  if (!error) return NextResponse.json({ ok: true });

  if (error.status === 429 || /rate.?limit/i.test(`${error.code} ${error.message}`)) {
    return NextResponse.json({ error: "rate" }, { status: 429 });
  }
  if (mode === "signin" && (error.code === "otp_disabled" || /signups? not allowed/i.test(error.message))) {
    return NextResponse.json({ error: "unknown" }, { status: 422 });
  }
  console.error("[auth/otp] send failed:", error.message);
  return NextResponse.json({ error: "failed" }, { status: 502 });
}
