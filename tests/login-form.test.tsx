import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const signInWithOtp = vi.fn();

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("next=/chat"),
}));
vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowser: () => ({ auth: { signInWithOtp } }),
}));

import { LoginForm } from "@/components/auth/login-form";

describe("login form", () => {
  beforeEach(() => {
    signInWithOtp.mockReset();
    document.cookie = "sw_next=; max-age=0; path=/";
  });

  it("validates the email and links the error to the field", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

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
    render(<LoginForm />);

    await user.type(screen.getByLabelText("Email"), "sam@example.com");
    await user.click(screen.getByRole("button", { name: "Email me a sign-in link" }));

    expect(signInWithOtp).toHaveBeenCalledWith({
      email: "sam@example.com",
      options: { shouldCreateUser: true },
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
    render(<LoginForm />);

    await user.type(screen.getByLabelText("Email"), "sam@example.com");
    await user.click(screen.getByRole("button", { name: "Email me a sign-in link" }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Too many sign-in emails"),
    );
  });
});
