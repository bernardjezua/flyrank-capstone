import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
vi.mock("@/lib/supabase/admin", () => ({ getSupabaseAdmin: () => ({ rpc }) }));

import { consumeOtp, OTP_PER_EMAIL, OTP_WINDOW_SECONDS, otpKey } from "@/lib/otp-limit";

describe("sign-in email limit", () => {
  beforeEach(() => rpc.mockReset());

  it("allows 5 per address per hour", () => {
    expect(OTP_PER_EMAIL).toBe(5);
    expect(OTP_WINDOW_SECONDS).toBe(3600);
  });

  it("keys on a hash of the lowercased address, never the address", () => {
    expect(otpKey(" Sam@Example.com ")).toBe(otpKey("sam@example.com"));
    expect(otpKey("sam@example.com")).not.toContain("sam");
    expect(otpKey("a@example.com")).not.toBe(otpKey("b@example.com"));
  });

  it("refuses once the database says the address is used up", async () => {
    rpc.mockResolvedValue({ data: false, error: null });
    expect(await consumeOtp("sam@example.com")).toBe(false);
    expect(rpc).toHaveBeenCalledWith("consume_otp", expect.objectContaining({ p_max: 5, p_window_seconds: 3600 }));
  });

  it("lets sign-in through when the counter itself is unavailable", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    rpc.mockResolvedValue({ data: null, error: { message: "function does not exist" } });
    expect(await consumeOtp("sam@example.com")).toBe(true);
    log.mockRestore();
  });
});
