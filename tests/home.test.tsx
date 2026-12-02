import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Home from "@/app/page";
import { faq, stack } from "@/lib/landing";

describe("landing page", () => {
  it("has one h1 and sends the demo call to action to /chat", () => {
    render(<Home />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const demoLinks = screen.getAllByRole("link", { name: "Try the demo" });
    expect(demoLinks.length).toBeGreaterThanOrEqual(2);
    for (const link of demoLinks) expect(link).toHaveAttribute("href", "/chat");
  });

  it("does not embed the live chat", () => {
    render(<Home />);
    expect(
      screen.queryByRole("textbox", { name: "Message to Sprintwise Coach" }),
    ).not.toBeInTheDocument();
  });

  it("uses every landing image and gives informative ones alt text", () => {
    const { container } = render(<Home />);
    const imgs = [...container.querySelectorAll("img")];
    // Next serves images through its optimizer, so match on the encoded name.
    const names = [
      "hero-phone-board",
      "team-idea",
      "wall-stickies",
      "board-team",
      "board-hands",
      "glass-hand",
      "tablet-talk",
      "glass-grid",
      "table-top",
    ];
    for (const name of names) {
      expect(
        imgs.some((img) => decodeURIComponent(img.getAttribute("src") ?? "").includes(name)),
        name,
      ).toBe(true);
    }
    const informative = imgs.filter((img) => !decodeURIComponent(img.src).includes("table-top"));
    for (const img of informative) expect(img.alt.length).toBeGreaterThan(10);
  });

  it("marks today in the example sprint and says it is example data", () => {
    render(<Home />);
    expect(screen.getByText("Wed").closest("li")).toHaveAttribute("aria-current", "date");
    expect(screen.getByText("Example sprint, not your data")).toBeInTheDocument();
  });

  it("has Why Sprintwise, Our stack and FAQ sections with matching content", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 2, name: "Why Sprintwise?" })).toBeInTheDocument();

    const stackSection = screen.getByRole("region", { name: "Our stack" });
    expect(within(stackSection).getAllByRole("listitem")).toHaveLength(stack.length);
    expect(within(stackSection).getByText("Next.js 16")).toBeInTheDocument();

    const faqSection = screen.getByRole("region", { name: "Questions, answered" });
    expect(faqSection.querySelectorAll("details")).toHaveLength(faq.length);
    for (const { q } of faq) expect(within(faqSection).getByText(q)).toBeInTheDocument();
  });

  it("publishes the FAQ as structured data", () => {
    const { container } = render(<Home />);
    const json = container.querySelector('script[type="application/ld+json"]')?.textContent ?? "";
    const data = JSON.parse(json);
    expect(data["@type"]).toBe("FAQPage");
    expect(data.mainEntity).toHaveLength(faq.length);
  });

  it("marks scroll-reveal blocks so reduced-motion CSS can show them", () => {
    const { container } = render(<Home />);
    const reveals = container.querySelectorAll("[data-reveal]");
    expect(reveals.length).toBeGreaterThan(10);
    // jsdom has no IntersectionObserver, so every block falls back to shown.
    for (const el of reveals) expect(el).toHaveAttribute("data-reveal", "shown");
  });
});
