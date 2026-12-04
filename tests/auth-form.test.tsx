import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const signInWithOtp = vi.fn();

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("next=/chat"),
}));
vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowser: () => ({ auth: { signInWithOtp } }),
}));

import { AuthForm } from "@/components/auth/auth-form";

describe("auth form", () => {
  beforeEach(() => {
    signInWithOtp.mockReset();
    document.cookie = "sw_next=; max-age=0; path=/";
  });

  it("validates the email and links the error to the field", async () => {
    const user = userEvent.setup();
    render(<AuthForm mode="signin" />);

    await user.type(screen.getByLabelText("Email"), "not-an-email");
    await user.click(screen.getByRole("button", { name: "Email me a sign-in link" }));

    const field = screen.getByLabelText("Email");
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription("Enter a valid email address");
    expect(signInWithOtp).not.toHaveBeenCalled();
  });

  it("sends the magic link, remembers where to go next, and confirms", async () => {
    signInWithOtp.mockResolvedValue({ error: null });
    const user = userEvent.setup();
    render(<AuthForm mode="signin" />);

    await user.type(screen.getByLabelText("Email"), "sam@example.com");
    await user.click(screen.getByRole("button", { name: "Email me a sign-in link" }));

    expect(signInWithOtp).toHaveBeenCalledWith({
      email: "sam@example.com",
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/auth/confirm` },
    });
    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("sam@example.com");
    expect(document.cookie).toContain("sw_next=%2Fchat");
    // Sending again is held back for a minute.
    expect(screen.getByRole("button", { name: /Send again in/ })).toBeDisabled();
  });

  it("explains a rate-limited send in plain words", async () => {
    signInWithOtp.mockResolvedValue({ error: { message: "email rate limit exceeded", status: 429 } });
    const user = userEvent.setup();
    render(<AuthForm mode="signin" />);

    await user.type(screen.getByLabelText("Email"), "sam@example.com");
    await user.click(screen.getByRole("button", { name: "Email me a sign-in link" }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Too many sign-in emails"),
    );
  });

  it("sign up creates the account and says so", async () => {
    signInWithOtp.mockResolvedValue({ error: null });
    const user = userEvent.setup();
    render(<AuthForm mode="signup" />);

    await user.type(screen.getByLabelText("Email"), "new@example.com");
    await user.click(screen.getByRole("button", { name: "Email me a sign-up link" }));

    expect(signInWithOtp).toHaveBeenCalledWith({
      email: "new@example.com",
      options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/auth/confirm` },
    });
    expect(await screen.findByRole("status")).toHaveTextContent("create your account");
  });

  it("points an unknown email on sign in to sign up", async () => {
    signInWithOtp.mockResolvedValue({
      error: { message: "Signups not allowed for otp", status: 422, code: "otp_disabled" },
    });
    const user = userEvent.setup();
    render(<AuthForm mode="signin" />);

    await user.type(screen.getByLabelText("Email"), "ghost@example.com");
    await user.click(screen.getByRole("button", { name: "Email me a sign-in link" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("couldn't find an account");
    expect(within(alert).getByRole("link", { name: "Get started instead" })).toHaveAttribute("href", "/signup");
  });

  it("keeps the submit button usable after a failure", async () => {
    signInWithOtp.mockResolvedValue({ error: { message: "boom", status: 500 } });
    const user = userEvent.setup();
    render(<AuthForm mode="signin" />);

    await user.type(screen.getByLabelText("Email"), "sam@example.com");
    const button = screen.getByRole("button", { name: "Email me a sign-in link" });
    await user.click(button);
    await screen.findByRole("alert");

    expect(button).toHaveAttribute("data-status", "error");
    expect(button).not.toBeDisabled();
    expect(button).not.toHaveAttribute("aria-busy");
  });
});
