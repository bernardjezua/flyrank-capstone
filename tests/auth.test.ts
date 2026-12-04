import { describe, expect, it } from "vitest";

import { safeNextPath } from "@/lib/auth/next-path";
import { normalizeSupabaseUrl } from "@/lib/supabase/env";
import { isTrialOver } from "@/lib/chat-errors";

describe("safeNextPath", () => {
  it("keeps same-site paths", () => {
    expect(safeNextPath("/chat")).toBe("/chat");
    expect(safeNextPath("/sprints/abc?x=1")).toBe("/sprints/abc?x=1");
  });

  it("refuses anything that could leave the site or loop", () => {
    for (const bad of [
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "javascript:alert(1)",
      "chat",
      "/login",
      "/auth/confirm?x=1",
      "",
      null,
      undefined,
    ]) {
      expect(safeNextPath(bad)).toBe("/");
    }
  });
});

describe("normalizeSupabaseUrl", () => {
  it("accepts a full URL or just the project ref", () => {
    expect(normalizeSupabaseUrl("https://abc123.supabase.co/")).toBe("https://abc123.supabase.co");
    expect(normalizeSupabaseUrl("abc123")).toBe("https://abc123.supabase.co");
    expect(normalizeSupabaseUrl("  abc123  ")).toBe("https://abc123.supabase.co");
  });

  it("returns null for nothing or nonsense", () => {
    expect(normalizeSupabaseUrl(undefined)).toBeNull();
    expect(normalizeSupabaseUrl("")).toBeNull();
    expect(normalizeSupabaseUrl("not a url!")).toBeNull();
  });
});

describe("isTrialOver", () => {
  it("recognises the server's trial-over answer, raw or parsed", () => {
    const body = JSON.stringify({ error: "Your free trial is over. Sign in to keep chatting.", code: "trial_exhausted" });
    expect(isTrialOver(new Error(body))).toBe(true);
    expect(isTrialOver(new Error("Your free trial is over."))).toBe(true);
    expect(isTrialOver(new Error("Too many requests"))).toBe(false);
  });
});
