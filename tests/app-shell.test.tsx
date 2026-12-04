import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AuthProvider } from "@/components/auth/auth-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

describe("app shell", () => {
  it("renders a home link and the main navigation in the header", () => {
    render(<SiteHeader />);
    expect(screen.getByRole("link", { name: "Sprintwise home" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByRole("link", { name: "Chat" })).toHaveAttribute(
      "href",
      "/chat",
    );
  });

  it("has no theme switcher", () => {
    render(<SiteHeader />);
    expect(
      screen.queryByRole("button", { name: "Change theme" }),
    ).not.toBeInTheDocument();
  });

  it("renders a contentinfo footer", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("contentinfo")).toHaveTextContent("Sprintwise");
  });

  it("folds the links into a compact menu under the header that opens and closes", async () => {
    const user = userEvent.setup();
    // Without a Supabase project the provider settles on demo-only mode: links plus the demo button.
    render(
      <AuthProvider>
        <SiteHeader />
      </AuthProvider>,
    );

    const toggle = screen.getByRole("button", { name: "Open menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById("mobile-menu")).toBeNull();

    await user.click(toggle);
    const close = screen.getByRole("button", { name: "Close menu", expanded: true });
    expect(close).toHaveAttribute("aria-controls", "mobile-menu");
    const menu = document.getElementById("mobile-menu") as HTMLElement;
    expect(menu.querySelectorAll("a")).toHaveLength(6); // five links plus the demo button
    // A dropdown panel, not a full-height sidebar.
    expect(menu.className).toContain("top-full");
    expect(menu.className).not.toContain("inset-y-0");

    await user.keyboard("{Escape}");
    expect(document.getElementById("mobile-menu")).toBeNull();
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
  });

  it("closes the menu after choosing a link", async () => {
    const user = userEvent.setup();
    render(<SiteHeader />);
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    const menu = document.getElementById("mobile-menu") as HTMLElement;
    await user.click(menu.querySelector('a[href="/board"]') as HTMLAnchorElement);
    expect(document.getElementById("mobile-menu")).toBeNull();
  });
});
