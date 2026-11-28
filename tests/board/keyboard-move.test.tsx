import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { Board } from "@/components/board/board";
import { addCard, emptyBoard } from "@/lib/board/actions";
import { STORAGE_KEY } from "@/lib/board/storage";
import { movedAcrossMessage, reorderedMessage } from "@/lib/board/messages";

const column = (name: string) => screen.getByRole("region", { name });

/** The board's own polite region (dnd-kit adds a second, assertive one for drags). */
const liveRegion = () =>
  document.querySelector<HTMLElement>('[role="status"][aria-live="polite"]')!;

describe("moving a card without dragging", () => {
  beforeEach(() => {
    window.localStorage.clear();
    let board = addCard(emptyBoard(), "fix-nav", {
      title: "Fix nav",
      priority: "med",
      sprintId: "S-1",
    });
    board = addCard(board, "write-docs", {
      title: "Write docs",
      priority: "low",
      sprintId: "S-1",
    });
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(board));
  });

  it("moves a card to Review from its menu using only the keyboard and announces it", async () => {
    const user = userEvent.setup();
    render(<Board />);

    expect(within(column("Backlog")).getByText("Fix nav")).toBeInTheDocument();

    // Tab to the card's menu button, open it, walk down to the item, press Enter.
    const menuButton = screen.getByRole("button", { name: "Actions for Fix nav" });
    menuButton.focus();
    await user.keyboard("{Enter}");
    await screen.findByRole("menu");

    for (let i = 0; i < 10; i++) {
      if (document.activeElement?.textContent === "Move to Review") break;
      await user.keyboard("{ArrowDown}");
    }
    expect(document.activeElement).toHaveTextContent("Move to Review");
    await user.keyboard("{Enter}");

    expect(within(column("Review")).getByText("Fix nav")).toBeInTheDocument();
    expect(within(column("Backlog")).queryByText("Fix nav")).not.toBeInTheDocument();

    const live = liveRegion();
    expect(live).toHaveTextContent("Moved 'Fix nav' to Review.");
    expect(live).toHaveTextContent(movedAcrossMessage("Fix nav", "review"));
  });

  it("reorders within a column with Move down and announces the new position", async () => {
    const user = userEvent.setup();
    render(<Board />);

    screen.getByRole("button", { name: "Actions for Fix nav" }).focus();
    await user.keyboard("{Enter}");
    await screen.findByRole("menu");
    for (let i = 0; i < 10; i++) {
      if (document.activeElement?.textContent === "Move down") break;
      await user.keyboard("{ArrowDown}");
    }
    await user.keyboard("{Enter}");

    const titles = within(column("Backlog"))
      .getAllByRole("heading", { level: 3 })
      .map((h) => h.textContent);
    expect(titles).toEqual(["Write docs", "Fix nav"]);
    expect(liveRegion()).toHaveTextContent(
      reorderedMessage("Fix nav", "backlog", 2, 2),
    );
  });

  it("shows 'No cards yet' with an Add button in empty columns", () => {
    render(<Board />);
    const review = within(column("Review"));
    expect(review.getByText("No cards yet")).toBeInTheDocument();
    expect(
      review.getByRole("button", { name: "Add card to Review" }),
    ).toBeInTheDocument();
  });
});
