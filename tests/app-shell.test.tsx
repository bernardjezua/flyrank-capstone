import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

describe("app shell", () => {
  it("renders a home link and an accessible theme toggle in the header", () => {
    render(<SiteHeader />);
    expect(screen.getByRole("link", { name: "Sprintwise home" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(
      screen.getByRole("button", { name: "Change theme" }),
    ).toBeInTheDocument();
  });

  it("renders a contentinfo footer", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("contentinfo")).toHaveTextContent("Sprintwise");
  });
});
