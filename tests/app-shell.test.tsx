import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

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
    expect(screen.getByRole("link", { name: "Coach" })).toHaveAttribute(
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

  it("folds the links into a sidebar menu that opens and closes", async () => {
    const user = userEvent.setup();
    render(<SiteHeader />);

    const toggle = screen.getByRole("button", { name: "Open menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    const menu = document.getElementById("mobile-menu") as HTMLDialogElement;
    expect(menu).not.toBeNull();
    expect(menu.hasAttribute("open")).toBe(false);

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(menu.hasAttribute("open")).toBe(true);
    expect(menu.querySelectorAll("a")).toHaveLength(6); // five links plus the demo button

    await user.keyboard("{Escape}");
    expect(menu.hasAttribute("open")).toBe(false);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("closes the sidebar after choosing a link", async () => {
    const user = userEvent.setup();
    render(<SiteHeader />);
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    const menu = document.getElementById("mobile-menu") as HTMLDialogElement;
    await user.click(menu.querySelector('a[href="/board"]') as HTMLAnchorElement);
    expect(menu.hasAttribute("open")).toBe(false);
  });
});
