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
      screen.queryByRole("textbox", { name: "Message to Sprintwise Assistant" }),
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
      "hero-multiscreen",
      "stairs-talk",
      "hands-flowchart",
      "office-lamps",
      "team-laughing",
      "kanban-office",
    ];
    for (const name of names) {
      expect(
        imgs.some((img) => decodeURIComponent(img.getAttribute("src") ?? "").includes(name)),
        name,
      ).toBe(true);
    }
    // The closing background and the tool logos are decorative: their names sit beside them.
    const decorative = (src: string) => src.includes("table-top") || src.includes("/logos/");
    const informative = imgs.filter((img) => !decorative(decodeURIComponent(img.src)));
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

  it("shows a logo for every tool, twice in the loop, and no React Hook Form", () => {
    render(<Home />);
    const section = screen.getByRole("region", { name: "Our stack" });
    const supplied = stack.filter((s) => s.image).length;
    expect(supplied).toBe(2); // shadcn/ui and Google Gemini use the supplied artwork
    expect(section.querySelectorAll("svg path")).toHaveLength((stack.length - supplied) * 2);
    const imgs = [...section.querySelectorAll("img")].map((i) => decodeURIComponent(i.getAttribute("src") ?? ""));
    expect(imgs.filter((s) => s.includes("shadcn"))).toHaveLength(2);
    expect(imgs.filter((s) => s.includes("gemini"))).toHaveLength(2);
    expect(within(section).queryByText("React Hook Form")).not.toBeInTheDocument();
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
  it("is a drag-only board: a grip on every card, no move buttons, and reset works", async () => {
    const user = userEvent.setup();
    render(<Home />);
    const board = screen.getByRole("region", { name: "Demo board columns" });
    for (const name of ["Backlog", "To do", "In progress", "Review", "Done"]) {
      expect(within(board).getByText(name)).toBeInTheDocument();
    }
    expect(screen.getByText("2 of 7 done")).toBeInTheDocument();

    expect(within(board).getAllByRole("button", { name: /^Drag “/ })).toHaveLength(7);
    expect(screen.queryByRole("button", { name: /^Move “/ })).not.toBeInTheDocument();

    // Dragging needs real layout, so the move itself is covered end to end (e2e/board-drag.spec.ts).
    await user.click(screen.getByRole("button", { name: "Reset the demo" }));
    expect(screen.getByText("Demo reset")).toBeInTheDocument();
    expect(screen.getByText("2 of 7 done")).toBeInTheDocument();
  });
});

describe("logo strip", () => {
  it("is a single seamless row with no pause button", () => {
    const { container } = render(<Home />);
    const marquee = container.querySelector(".marquee") as HTMLElement;
    const lists = marquee.querySelectorAll("ul");
    expect(lists).toHaveLength(2); // the list and its copy, side by side
    expect(lists[1]).toHaveAttribute("aria-hidden", "true");
    for (const ul of lists) expect(ul.className).toContain("flex-nowrap");
    expect(screen.queryByRole("button", { name: /scrolling/i })).not.toBeInTheDocument();
  });
});
