import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CardFormDialog } from "@/components/board/card-form-dialog";
import { cardFormSchema, toCardInput, type CardFormValues } from "@/lib/board/schema";

const EMPTY: CardFormValues = {
  title: "",
  description: "",
  priority: "med",
  estimate: "",
  sprintId: "",
};

function setup(defaultValues: CardFormValues = EMPTY) {
  const onSubmit = vi.fn();
  const user = userEvent.setup();
  render(
    <CardFormDialog
      open
      onOpenChange={() => {}}
      heading="Add card to Backlog"
      description="Title and sprint ID are required."
      submitLabel="Add card"
      defaultValues={defaultValues}
      onSubmit={onSubmit}
    />,
  );
  return { onSubmit, user };
}

describe("card form validation", () => {
  it("shows 'Title is required' and keeps focus on the title field", async () => {
    const { onSubmit, user } = setup();
    const title = screen.getByLabelText(/^Title/);
    await user.type(screen.getByLabelText(/^Sprint ID/), "S-1");

    await user.click(screen.getByRole("button", { name: "Add card" }));

    const message = await screen.findByText("Title is required");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(title).toHaveFocus();
    expect(title).toHaveAttribute("aria-invalid", "true");
    expect(title.getAttribute("aria-describedby")).toBe(message.id);
  });

  it("treats a whitespace-only title as empty", async () => {
    const { onSubmit, user } = setup();
    await user.type(screen.getByLabelText(/^Title/), "   ");
    await user.type(screen.getByLabelText(/^Sprint ID/), "S-1");
    await user.click(screen.getByRole("button", { name: "Add card" }));

    expect(await screen.findByText("Title is required")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("rejects a title longer than 120 characters but accepts exactly 120", async () => {
    const { onSubmit, user } = setup();
    const title = screen.getByLabelText(/^Title/);
    await user.type(screen.getByLabelText(/^Sprint ID/), "S-1");

    await user.click(title);
    await user.paste("x".repeat(121));
    await user.click(screen.getByRole("button", { name: "Add card" }));
    expect(
      await screen.findByText("Title must be 120 characters or fewer"),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.clear(title);
    await user.paste("x".repeat(120));
    await user.click(screen.getByRole("button", { name: "Add card" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("requires a sprint ID and links its error with aria-describedby", async () => {
    const { user } = setup();
    await user.type(screen.getByLabelText(/^Title/), "Fix nav");
    await user.click(screen.getByRole("button", { name: "Add card" }));

    const message = await screen.findByText("Sprint ID is required");
    const sprint = screen.getByLabelText(/^Sprint ID/);
    expect(sprint.getAttribute("aria-describedby")).toContain(message.id);
  });

  it("rejects an estimate that is not a whole number from 0 to 100", () => {
    const base = { ...EMPTY, title: "T", sprintId: "S-1" };
    expect(cardFormSchema.safeParse({ ...base, estimate: "3.5" }).success).toBe(false);
    expect(cardFormSchema.safeParse({ ...base, estimate: "101" }).success).toBe(false);
    expect(cardFormSchema.safeParse({ ...base, estimate: "-1" }).success).toBe(false);
    expect(cardFormSchema.safeParse({ ...base, estimate: "" }).success).toBe(true);
    expect(cardFormSchema.safeParse({ ...base, estimate: "100" }).success).toBe(true);
  });

  it("submits trimmed values converted to the card shape", async () => {
    const { onSubmit, user } = setup();
    await user.type(screen.getByLabelText(/^Title/), "  Fix nav  ");
    await user.type(screen.getByLabelText(/^Estimate/), "5");
    await user.type(screen.getByLabelText(/^Sprint ID/), "S-12");
    await user.click(screen.getByRole("button", { name: "Add card" }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: "Fix nav",
      description: undefined,
      priority: "med",
      estimate: 5,
      sprintId: "S-12",
    });
  });
});

describe("toCardInput", () => {
  it("maps empty optional strings to undefined", () => {
    expect(
      toCardInput({ title: "T", description: "", priority: "low", estimate: "", sprintId: "S" }),
    ).toEqual({
      title: "T",
      description: undefined,
      priority: "low",
      estimate: undefined,
      sprintId: "S",
    });
  });
});
