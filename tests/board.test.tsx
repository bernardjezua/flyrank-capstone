import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { Board } from "@/components/board/board";
import { actions } from "@/lib/sprintwise";

function column(name: string) {
  return screen.getByRole("region", { name });
}

describe("board", () => {
  beforeEach(() => {
    window.localStorage.clear();
    actions.reset();
  });

  it("shows the example sprint across five labelled columns", () => {
    render(<Board />);
    for (const name of ["Backlog", "To do", "In progress", "Review", "Done"]) {
      expect(column(name)).toBeInTheDocument();
    }
    expect(within(column("Done")).getByText("Draft onboarding copy")).toBeInTheDocument();
  });

  it("adds a task with a validated form and announces it", async () => {
    const user = userEvent.setup();
    render(<Board />);

    await user.click(screen.getByRole("button", { name: "Add task" }));
    const input = screen.getByLabelText("New task");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Describe the task");

    await user.type(input, "Write the retro notes");
    await user.click(screen.getByRole("button", { name: "Add task" }));

    expect(within(column("To do")).getByText("Write the retro notes")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Added “Write the retro notes” to To do",
    );
  });

  it("moves a task to the next column by keyboard and announces it", async () => {
    const user = userEvent.setup();
    render(<Board />);

    const move = screen.getByRole("button", {
      name: "Move “Plan the retro” to In progress",
    });
    move.focus();
    await user.keyboard("{Enter}");

    expect(within(column("In progress")).getByText("Plan the retro")).toBeInTheDocument();
    expect(within(column("To do")).queryByText("Plan the retro")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Moved “Plan the retro” to In progress",
    );
  });

  it("disables moving past the first and last columns", () => {
    render(<Board />);
    expect(screen.getByRole("button", { name: "Already first column" })).toBeDisabled();
    expect(screen.getAllByRole("button", { name: "Already last column" })[0]).toBeDisabled();
  });

  it("deletes a task", async () => {
    const user = userEvent.setup();
    render(<Board />);
    await user.click(screen.getByRole("button", { name: "Delete “Plan the retro”" }));
    expect(screen.queryByText("Plan the retro")).not.toBeInTheDocument();
  });
});
