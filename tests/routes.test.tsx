import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import BoardPage from "@/app/board/page";
import SettingsPage from "@/app/settings/page";
import NewSprintPage from "@/app/sprints/new/page";
import SprintsPage from "@/app/sprints/page";
import { SiteNav } from "@/components/site-nav";

vi.mock("next/navigation", () => ({
  usePathname: () => "/sprints/new",
  useRouter: () => ({ push: vi.fn() }),
}));

describe("placeholder routes", () => {
  it.each([
    ["Board", BoardPage],
    ["Sprints", SprintsPage],
    ["New sprint", NewSprintPage],
    ["Settings", SettingsPage],
  ])("renders one h1 for %s", (name, Page) => {
    render(<Page />);
    expect(
      screen.getByRole("heading", { level: 1, name }),
    ).toBeInTheDocument();
  });
});

describe("site nav", () => {
  it("marks the current section with aria-current", () => {
    render(<SiteNav />);
    expect(screen.getByRole("link", { name: "Sprints" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Board" })).not.toHaveAttribute(
      "aria-current",
    );
  });
});
