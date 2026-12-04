import { createHmac } from "node:crypto";

import { getSupabaseAdmin } from "@/lib/supabase/admin";

/** At most this many sign-in emails per address, per window. */
export const OTP_PER_EMAIL = 5;
export const OTP_WINDOW_SECONDS = 60 * 60;

/** Only a keyed hash of the address is stored, never the address itself. */
export function otpKey(email: string): string {
  const salt = process.env.SUPABASE_SECRET_KEY ?? "";
  const hash = createHmac("sha256", salt).update(email.trim().toLowerCase()).digest("hex").slice(0, 32);
  return `otp:${hash}`;
}

/**
 * Counts one sign-in email for this address. `false` means the address is over its limit.
 * If the counter cannot be reached (not configured, migration not run) this lets the request
 * through and logs: signing in must not break because the guard did, and Supabase still applies
 * its own project-wide email limit.
 */
export async function consumeOtp(email: string): Promise<boolean> {
  const admin = getSupabaseAdmin();
  if (!admin) return true;
  const { data, error } = await admin.rpc("consume_otp", {
    p_key: otpKey(email),
    p_max: OTP_PER_EMAIL,
    p_window_seconds: OTP_WINDOW_SECONDS,
  });
  if (error) {
    console.error("[otp] consume_otp failed:", error.message);
    return true;
  }
  return data === true;
}
