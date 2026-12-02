import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SprintForm } from "@/components/sprints/sprint-form";
import { actions, getSprintwiseState } from "@/lib/sprintwise";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

describe("new sprint form", () => {
  beforeEach(() => {
    window.localStorage.clear();
    actions.reset();
    push.mockClear();
  });

  it("links an inline error to the field and clears it once fixed", async () => {
    const user = userEvent.setup();
    render(<SprintForm />);
    const name = await screen.findByLabelText("Name");

    await user.clear(name);
    await user.click(screen.getByRole("button", { name: "Create sprint" }));

    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveAccessibleDescription("Give the sprint a name");
    expect(push).not.toHaveBeenCalled();

    await user.type(name, "Launch week");
    await user.click(screen.getByRole("button", { name: "Create sprint" }));
    expect(name).not.toHaveAttribute("aria-invalid");
  });

  it("rejects a goal over 200 characters and keeps the hint on the field", async () => {
    const user = userEvent.setup();
    render(<SprintForm />);
    const goal = await screen.findByLabelText("Goal");
    expect(goal).toHaveAccessibleDescription("One sentence. Optional");

    await user.click(goal);
    await user.paste("x".repeat(201));
    await user.click(screen.getByRole("button", { name: "Create sprint" }));
    expect(goal).toHaveAccessibleDescription(/Keep the goal under 200 characters/);
  });

  it("creates the sprint and opens it", async () => {
    const user = userEvent.setup();
    const before = getSprintwiseState()!.sprints.length;
    render(<SprintForm />);
    const name = await screen.findByLabelText("Name");

    await user.clear(name);
    await user.type(name, "Launch week");
    await user.type(screen.getByLabelText("Goal"), "Ship the board");
    await user.click(screen.getByRole("button", { name: "Create sprint" }));

    const sprints = getSprintwiseState()!.sprints;
    expect(sprints).toHaveLength(before + 1);
    expect(sprints.at(-1)).toMatchObject({ name: "Launch week", goal: "Ship the board" });
    expect(push).toHaveBeenCalledWith(`/sprints/${sprints.at(-1)!.id}`);
  });

  it("previews the name as it is typed", async () => {
    const user = userEvent.setup();
    render(<SprintForm />);
    const name = await screen.findByLabelText("Name");
    await user.clear(name);
    expect(screen.getByRole("complementary", { name: "Preview" })).toHaveTextContent("Untitled sprint");
    await user.type(name, "Retro prep");
    expect(screen.getByRole("complementary", { name: "Preview" })).toHaveTextContent("Retro prep");
  });
});
