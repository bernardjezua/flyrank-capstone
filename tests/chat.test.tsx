import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Markdown, parseBlocks } from "@/components/chat/markdown";

describe("parseBlocks", () => {
  it("keeps an unclosed code fence open instead of swallowing the message", () => {
    expect(parseBlocks("Intro\n\n```ts\nconst a = 1;")).toEqual([
      { type: "paragraph", text: "Intro" },
      { type: "code", text: "const a = 1;" },
    ]);
  });

  it("groups bullets and numbered items into separate lists", () => {
    expect(parseBlocks("- a\n- b\n\n1. c\n2. d")).toEqual([
      { type: "list", ordered: false, items: ["a", "b"] },
      { type: "list", ordered: true, items: ["c", "d"] },
    ]);
  });
});

describe("Markdown", () => {
  it("leaves a dangling ** as plain text until it is closed", () => {
    const { container, rerender } = render(<Markdown text="Use **bold" />);
    expect(container.querySelector("strong")).toBeNull();
    expect(container).toHaveTextContent("Use **bold");

    rerender(<Markdown text="Use **bold** now" />);
    expect(screen.getByText("bold").tagName).toBe("STRONG");
  });

  it("renders inline code and never injects HTML", () => {
    const { container } = render(
      <Markdown text={"Run `npm test` <img src=x onerror=alert(1)>"} />,
    );
    expect(screen.getByText("npm test").tagName).toBe("CODE");
    expect(container.querySelector("img")).toBeNull();
  });
});
