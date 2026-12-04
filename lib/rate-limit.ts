import { CHAT_DAILY_BUDGET, CHAT_RATE_LIMIT } from "@/lib/chat-config";

/**
 * Best-effort abuse guard for the chat route, with no extra service to run.
 *
 * State lives in the memory of one server instance. On Vercel, instances are
 * short-lived and not shared, so this stops a script hammering one instance
 * but is not a hard global cap. The hard ceilings are the per-request caps in
 * lib/chat-config.ts and the quota on the Gemini key itself. For a strict
 * global limit, swap `store` for a shared one such as Upstash Redis.
 */

type Window = { count: number; resetAt: number };

const perClient = new Map<string, Window>();
const daily: Window = { count: 0, resetAt: 0 };

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_TRACKED_CLIENTS = 5000;

export type LimitResult =
  | { ok: true }
  | { ok: false; retryAfterSeconds: number; scope: "client" | "daily" };

export function clientId(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || req.headers.get("x-real-ip") || "unknown";
}

export function checkRateLimit(id: string, now = Date.now()): LimitResult {
  if (now >= daily.resetAt) {
    daily.count = 0;
    daily.resetAt = now + DAY_MS;
  }
  if (daily.count >= CHAT_DAILY_BUDGET) {
    return { ok: false, scope: "daily", retryAfterSeconds: Math.ceil((daily.resetAt - now) / 1000) };
  }

  let entry = perClient.get(id);
  if (!entry || now >= entry.resetAt) {
    if (perClient.size >= MAX_TRACKED_CLIENTS) pruneExpired(now);
    entry = { count: 0, resetAt: now + CHAT_RATE_LIMIT.windowMs };
    perClient.set(id, entry);
  }
  if (entry.count >= CHAT_RATE_LIMIT.max) {
    return { ok: false, scope: "client", retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000) };
  }

  entry.count += 1;
  daily.count += 1;
  return { ok: true };
}

function pruneExpired(now: number) {
  for (const [id, entry] of perClient) {
    if (now >= entry.resetAt) perClient.delete(id);
  }
  // Still full of live entries: drop the oldest so memory stays bounded.
  if (perClient.size >= MAX_TRACKED_CLIENTS) {
    const oldest = perClient.keys().next().value;
    if (oldest !== undefined) perClient.delete(oldest);
  }
}

/** Test-only: clear all counters. */
export function resetRateLimit() {
  perClient.clear();
  daily.count = 0;
  daily.resetAt = 0;
}
