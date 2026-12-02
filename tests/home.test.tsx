import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Home from "@/app/page";

describe("home page", () => {
  it("has one h1 and a demo you can try right on the page", () => {
    render(<Home />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    for (const link of screen.getAllByRole("link", { name: "Try the demo" })) {
      expect(link).toHaveAttribute("href", "#demo");
    }
    const demo = document.getElementById("demo");
    expect(demo).not.toBeNull();
    expect(
      within(demo as HTMLElement).getByRole("textbox", {
        name: "Message to Sprintwise Coach",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Plan a sprint" })).toHaveAttribute(
      "href",
      "/sprints/new",
    );
  });

  it("links to every screen from the index", () => {
    render(<Home />);
    const index = screen.getByRole("region", { name: "Everywhere you can go" });
    const hrefs = within(index)
      .getAllByRole("link")
      .map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual([
      "/board",
      "/sprints",
      "/sprints/new",
      "/chat",
      "/settings",
      "/health",
    ]);
  });

  it("marks today in the example sprint and says it is example data", () => {
    render(<Home />);
    const days = screen.getByRole("list", { name: "Days of the sprint" });
    expect(within(days).getByText("Wed").closest("li")).toHaveAttribute(
      "aria-current",
      "date",
    );
    expect(screen.getByText("Example sprint, not your data")).toBeInTheDocument();
  });
});
