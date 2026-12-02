import { render, screen } from "@testing-library/react";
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
});
