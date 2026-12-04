import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const send = vi.fn();

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("next=/chat"),
}));

import { AuthForm } from "@/components/auth/auth-form";

/** The server answers with JSON; `body` is what it says. */
function answer(status: number, body: object) {
  send.mockResolvedValue(new Response(JSON.stringify(body), { status }));
}
const lastCall = () => {
  const [url, init] = send.mock.calls.at(-1)!;
  return { url, ...JSON.parse(init.body as string) };
};

describe("auth form", () => {
  beforeEach(() => {
    send.mockReset();
    vi.stubGlobal("fetch", send);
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
    expect(send).not.toHaveBeenCalled();
  });

  it("asks the server to send the link, remembers where to go next, and confirms", async () => {
    answer(200, { ok: true });
    const user = userEvent.setup();
    render(<AuthForm mode="signin" />);

    await user.type(screen.getByLabelText("Email"), "sam@example.com");
    await user.click(screen.getByRole("button", { name: "Email me a sign-in link" }));

    expect(lastCall()).toMatchObject({ url: "/api/auth/otp", email: "sam@example.com", mode: "signin" });
    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("sam@example.com");
    expect(document.cookie).toContain("sw_next=%2Fchat");
    // Sending again is held back for a minute.
    expect(screen.getByRole("button", { name: /Send again in/ })).toBeDisabled();
  });

  it("explains a rate-limited send in plain words", async () => {
    answer(429, { error: "rate" });
    const user = userEvent.setup();
    render(<AuthForm mode="signin" />);

    await user.type(screen.getByLabelText("Email"), "sam@example.com");
    await user.click(screen.getByRole("button", { name: "Email me a sign-in link" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Too many sign-in emails");
  });

  it("says so when this address has used its 5 emails for the hour", async () => {
    answer(429, { error: "limit" });
    const user = userEvent.setup();
    render(<AuthForm mode="signin" />);

    await user.type(screen.getByLabelText("Email"), "sam@example.com");
    await user.click(screen.getByRole("button", { name: "Email me a sign-in link" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("5 links for this email");
  });

  it("sign up creates the account and says so", async () => {
    answer(200, { ok: true });
    const user = userEvent.setup();
    render(<AuthForm mode="signup" />);

    await user.type(screen.getByLabelText("Email"), "new@example.com");
    await user.click(screen.getByRole("button", { name: "Email me a sign-up link" }));

    expect(lastCall()).toMatchObject({ email: "new@example.com", mode: "signup" });
    expect(await screen.findByRole("status")).toHaveTextContent("create your account");
  });

  it("points an unknown email on sign in to get started", async () => {
    answer(422, { error: "unknown" });
    const user = userEvent.setup();
    render(<AuthForm mode="signin" />);

    await user.type(screen.getByLabelText("Email"), "ghost@example.com");
    await user.click(screen.getByRole("button", { name: "Email me a sign-in link" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("couldn't find an account");
    expect(within(alert).getByRole("link", { name: "Get started instead" })).toHaveAttribute("href", "/signup");
  });

  it("keeps the submit button usable after a failure", async () => {
    send.mockRejectedValue(new Error("offline"));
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
