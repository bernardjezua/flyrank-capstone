import { createHmac } from "node:crypto";

import { clientId } from "@/lib/rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { ANON_COOKIE, TRIAL_IP_MAX, TRIAL_MESSAGES } from "@/lib/trial";

/**
 * Server-side trial counting. The counts live in Postgres (table trial_usage,
 * written only with the service-role key), so they survive restarts, are shared
 * by every server instance, and cannot be edited from the browser. Each visitor
 * is counted twice: by cookie (the 5-message trial) and by hashed IP (a backstop).
 */

function cookieValue(req: Request, name: string): string | null {
  const header = req.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=") || null;
  }
  return null;
}

/** Raw IPs are never stored: only a keyed hash. */
function keysFor(req: Request) {
  const salt = process.env.SUPABASE_SECRET_KEY ?? "";
  const ip = createHmac("sha256", salt).update(clientId(req)).digest("hex").slice(0, 32);
  const anon = cookieValue(req, ANON_COOKIE);
  return { ip: `ip:${ip}`, cookie: anon ? `c:${anon.slice(0, 64)}` : null };
}

/** Counts one message. `ok: false` means the trial is used up; `unavailable` means we cannot count. */
export async function consumeTrial(
  req: Request,
): Promise<{ ok: true } | { ok: false; reason: "exhausted" | "unavailable" }> {
  const admin = getSupabaseAdmin();
  if (!admin) return { ok: false, reason: "unavailable" };
  const keys = keysFor(req);

  const attempts: [string, number][] = [[keys.ip, TRIAL_IP_MAX]];
  if (keys.cookie) attempts.push([keys.cookie, TRIAL_MESSAGES]);

  for (const [key, max] of attempts) {
    const { data, error } = await admin.rpc("consume_trial", { p_key: key, p_max: max });
    if (error) {
      console.error("[trial] consume_trial failed:", error.message);
      return { ok: false, reason: "unavailable" };
    }
    if (data !== true) return { ok: false, reason: "exhausted" };
  }
  return { ok: true };
}

/** How many free messages this visitor has left. Null when it cannot be known. */
export async function trialRemaining(req: Request): Promise<number | null> {
  const admin = getSupabaseAdmin();
  if (!admin) return null;
  const keys = keysFor(req);
  const wanted = [keys.ip, ...(keys.cookie ? [keys.cookie] : [])];
  const { data, error } = await admin.from("trial_usage").select("key,count").in("key", wanted);
  if (error) return null;
  const used = new Map((data ?? []).map((r) => [r.key as string, r.count as number]));
  const byCookie = TRIAL_MESSAGES - (keys.cookie ? (used.get(keys.cookie) ?? 0) : 0);
  const byIp = TRIAL_IP_MAX - (used.get(keys.ip) ?? 0);
  return Math.max(0, Math.min(byCookie, byIp, TRIAL_MESSAGES));
}
