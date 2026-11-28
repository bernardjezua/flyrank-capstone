import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { Board } from "@/components/board/board";
import {
  addTask,
  moveTask,
  parseTasks,
  removeTask,
  SEED_TASKS,
  type Task,
} from "@/lib/board";

const task = (column: Task["column"]): Task => ({
  id: "t1",
  title: "Task",
  notes: "",
  column,
});

describe("board logic", () => {
  it("moves a task one column and stops at the edges", () => {
    expect(moveTask([task("todo")], "t1", 1)[0].column).toBe("progress");
    expect(moveTask([task("todo")], "t1", -1)[0].column).toBe("backlog");
    expect(moveTask([task("backlog")], "t1", -1)[0].column).toBe("backlog");
    expect(moveTask([task("done")], "t1", 1)[0].column).toBe("done");
  });

  it("adds and removes tasks", () => {
    const added = addTask([], { title: "A", notes: "", column: "todo" }, "x");
    expect(added).toEqual([{ id: "x", title: "A", notes: "", column: "todo" }]);
    expect(removeTask(added, "x")).toEqual([]);
  });

  it("falls back to the seed for missing or invalid stored data", () => {
    expect(parseTasks(null)).toEqual(SEED_TASKS);
    expect(parseTasks("not json")).toEqual(SEED_TASKS);
    expect(parseTasks('[{"id":"1","title":"","column":"nope"}]')).toEqual(
      SEED_TASKS,
    );
  });
});

describe("<Board />", () => {
  beforeEach(() => window.localStorage.clear());

  it("moves a task by keyboard, announces it and keeps focus on the control", async () => {
    const user = userEvent.setup();
    render(<Board />);

    const backlog = screen.getByRole("region", { name: "Backlog" });
    const move = within(backlog).getByRole("button", {
      name: 'Move "Write the sprint review notes" to To do',
    });
    move.focus();
    await user.keyboard("{Enter}");

    const todo = screen.getByRole("region", { name: "To do" });
    expect(
      within(todo).getByText("Write the sprint review notes"),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      'Moved "Write the sprint review notes" to To do.',
    );
    expect(document.activeElement).toHaveAccessibleName(
      'Move "Write the sprint review notes" to In progress',
    );
  });

  it("shows an inline error linked to the field when the title is empty", async () => {
    const user = userEvent.setup();
    render(<Board />);

    await user.click(screen.getByRole("button", { name: "Add task" }));

    const title = screen.getByLabelText("Title");
    expect(title).toHaveAttribute("aria-invalid", "true");
    expect(title).toHaveAccessibleDescription("Enter a task title.");
  });

  it("adds a task to the chosen column and announces it", async () => {
    const user = userEvent.setup();
    render(<Board />);

    await user.type(screen.getByLabelText("Title"), "Ship it");
    await user.selectOptions(screen.getByLabelText("Column"), "review");
    await user.click(screen.getByRole("button", { name: "Add task" }));

    const review = screen.getByRole("region", { name: "In review" });
    expect(within(review).getByText("Ship it")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      'Added "Ship it" to In review.',
    );
  });

  it("deletes a task and announces it", async () => {
    const user = userEvent.setup();
    render(<Board />);

    await user.click(
      screen.getByRole("button", { name: 'Delete "Plan the sprint goal"' }),
    );

    expect(screen.queryByText("Plan the sprint goal")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      'Deleted "Plan the sprint goal".',
    );
  });
});
