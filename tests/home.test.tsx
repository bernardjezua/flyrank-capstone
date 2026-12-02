import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

  it("has Why Sprintwise, Our stack, pricing and FAQ sections with matching content", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 2, name: "Why Sprintwise?" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Simple pricing: it is free" })).toBeInTheDocument();

    const stackSection = screen.getByRole("region", { name: "Our stack" });
    // The scrolling strip repeats its list for a seamless loop; the copy is aria-hidden.
    expect(within(stackSection).getAllByRole("listitem")).toHaveLength(stack.length);
    expect(within(stackSection).getAllByText("Next.js 16").length).toBeGreaterThanOrEqual(1);

    const faqSection = screen.getByRole("region", { name: "Questions, answered" });
    expect(faqSection.querySelectorAll("details")).toHaveLength(faq.length);
    for (const { q } of faq) expect(within(faqSection).getByText(q)).toBeInTheDocument();
  });

  it("shows a real logo for every tool, twice in the loop", () => {
    render(<Home />);
    const section = screen.getByRole("region", { name: "Our stack" });
    expect(section.querySelectorAll("svg path")).toHaveLength(stack.length * 2);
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

describe("live board demo on the landing page", () => {
  it("lets a visitor move a card and updates the progress", async () => {
    const user = userEvent.setup();
    render(<Home />);
    const board = screen.getByRole("region", { name: "Demo board columns" });
    for (const name of ["Backlog", "To do", "In progress", "Review", "Done"]) {
      expect(within(board).getByText(name)).toBeInTheDocument();
    }
    expect(screen.getByText("2 of 7 done")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Move “Review board column spacing” to Done" }));
    expect(screen.getByText("3 of 7 done")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Moved “Review board column spacing” to Done");

    await user.click(screen.getByRole("button", { name: "Reset the demo" }));
    expect(screen.getByText("2 of 7 done")).toBeInTheDocument();
  });
});

describe("logo strip", () => {
  it("is a single row that can be paused", async () => {
    const user = userEvent.setup();
    const { container } = render(<Home />);
    const marquee = container.querySelector(".marquee") as HTMLElement;
    expect(marquee.querySelectorAll("ul")).toHaveLength(2); // the list and its seamless copy
    expect(marquee.dataset.paused).toBe("false");

    const pause = screen.getByRole("button", { name: "Pause scrolling" });
    expect(pause).toHaveAttribute("aria-pressed", "false");
    await user.click(pause);
    expect(marquee.dataset.paused).toBe("true");
    expect(screen.getByRole("button", { name: "Play scrolling" })).toHaveAttribute("aria-pressed", "true");
  });
});
