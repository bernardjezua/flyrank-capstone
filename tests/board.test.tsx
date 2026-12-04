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
    // dnd-kit adds its own live region, so find ours by its text.
    expect(screen.getByText("Added “Write the retro notes” to To do")).toBeInTheDocument();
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
    expect(screen.getByText("Moved “Plan the retro” to In progress")).toBeInTheDocument();
  });

  it("disables moving past the first and last columns", () => {
    render(<Board />);
    expect(screen.getByRole("button", { name: "Already first column" })).toBeDisabled();
    expect(screen.getAllByRole("button", { name: "Already last column" })[0]).toBeDisabled();
  });

  it("asks before deleting a task, and Cancel keeps it", async () => {
    const user = userEvent.setup();
    render(<Board />);
    await user.click(screen.getByRole("button", { name: "Delete “Plan the retro”" }));

    const dialog = await screen.findByRole("alertdialog", { name: "Delete this task?" });
    expect(dialog).toHaveAccessibleDescription(/Plan the retro/);
    // Cancel has the first focus, so Enter can never delete by accident.
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.getByText("Plan the retro")).toBeInTheDocument();
  });

  it("deletes a task once it is confirmed and announces it", async () => {
    const user = userEvent.setup();
    render(<Board />);
    await user.click(screen.getByRole("button", { name: "Delete “Plan the retro”" }));
    await user.click(await screen.findByRole("button", { name: "Delete task" }));

    expect(screen.queryByText("Plan the retro")).not.toBeInTheDocument();
    expect(screen.getByText("Deleted “Plan the retro”")).toBeInTheDocument();
  });

  it("gives every card a keyboard drag handle next to the arrow buttons", () => {
    render(<Board />);
    const handle = screen.getByRole("button", { name: "Drag “Plan the retro”" });
    expect(handle).toHaveAttribute("aria-roledescription", "draggable");
    expect(handle).toHaveAttribute("tabindex", "0");
  });
});
