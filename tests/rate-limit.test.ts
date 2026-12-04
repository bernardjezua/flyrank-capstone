import { beforeEach, describe, expect, it } from "vitest";

import { CHAT_DAILY_BUDGET, CHAT_RATE_LIMIT } from "@/lib/chat-config";
import { checkRateLimit, clientId, resetRateLimit } from "@/lib/rate-limit";

beforeEach(resetRateLimit);

describe("checkRateLimit", () => {
  it("allows up to the per-window max, then blocks with a retry time", () => {
    const t = 1_000_000;
    for (let i = 0; i < CHAT_RATE_LIMIT.max; i++) {
      expect(checkRateLimit("a", t).ok).toBe(true);
    }
    const blocked = checkRateLimit("a", t + 1000);
    expect(blocked).toMatchObject({ ok: false, scope: "client" });
    if (!blocked.ok) expect(blocked.retryAfterSeconds).toBe(59);
  });

  it("tracks clients separately and frees them after the window", () => {
    const t = 1_000_000;
    for (let i = 0; i < CHAT_RATE_LIMIT.max; i++) checkRateLimit("a", t);
    expect(checkRateLimit("b", t).ok).toBe(true);
    expect(checkRateLimit("a", t + CHAT_RATE_LIMIT.windowMs).ok).toBe(true);
  });

  it("stops everyone once the daily budget is spent", () => {
    const t = 1_000_000;
    for (let i = 0; i < CHAT_DAILY_BUDGET; i++) checkRateLimit(`c${i}`, t);
    expect(checkRateLimit("fresh", t)).toMatchObject({ ok: false, scope: "daily" });
  });
});

describe("clientId", () => {
  it("uses the first forwarded address, then x-real-ip, then a fallback", () => {
    const h = (headers: Record<string, string>) => new Request("http://x", { headers });
    expect(clientId(h({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" }))).toBe("1.2.3.4");
    expect(clientId(h({ "x-real-ip": "9.9.9.9" }))).toBe("9.9.9.9");
    expect(clientId(h({}))).toBe("unknown");
  });
});
