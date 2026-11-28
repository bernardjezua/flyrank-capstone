import { describe, expect, it } from "vitest";

import {
  addCard,
  deleteCard,
  emptyBoard,
  findColumn,
  moveCard,
  updateCard,
} from "@/lib/board/actions";
import { boardStateSchema } from "@/lib/board/schema";
import type { BoardState, CardInput } from "@/lib/board/types";

const input = (title: string): CardInput => ({
  title,
  priority: "med",
  sprintId: "S-1",
});

/** Board with a, b, c in To do and d in Backlog. */
function seeded(): BoardState {
  let state = emptyBoard();
  state = addCard(state, "a", input("A"), "todo");
  state = addCard(state, "b", input("B"), "todo");
  state = addCard(state, "c", input("C"), "todo");
  state = addCard(state, "d", input("D"));
  return state;
}

describe("addCard", () => {
  it("appends to the bottom of the chosen column, defaulting to Backlog", () => {
    const state = seeded();
    expect(state.order.todo).toEqual(["a", "b", "c"]);
    expect(state.order.backlog).toEqual(["d"]);
    expect(state.cards.a).toEqual({ id: "a", ...input("A") });
  });

  it("does not mutate the previous state", () => {
    const before = emptyBoard();
    addCard(before, "x", input("X"));
    expect(before).toEqual(emptyBoard());
  });
});

describe("updateCard", () => {
  it("replaces card fields but keeps id and position", () => {
    const state = updateCard(seeded(), "b", { ...input("B2"), estimate: 5 });
    expect(state.cards.b).toEqual({ id: "b", ...input("B2"), estimate: 5 });
    expect(state.order.todo).toEqual(["a", "b", "c"]);
  });

  it("ignores unknown ids", () => {
    const state = seeded();
    expect(updateCard(state, "nope", input("X"))).toBe(state);
  });
});

describe("moveCard", () => {
  it("moves a card to another column at the given index", () => {
    const state = moveCard(seeded(), "d", "todo", 1);
    expect(state.order.backlog).toEqual([]);
    expect(state.order.todo).toEqual(["a", "d", "b", "c"]);
    expect(findColumn(state, "d")).toBe("todo");
  });

  it("reorders within a column (down)", () => {
    expect(moveCard(seeded(), "a", "todo", 2).order.todo).toEqual(["b", "c", "a"]);
  });

  it("reorders within a column (up)", () => {
    expect(moveCard(seeded(), "c", "todo", 0).order.todo).toEqual(["c", "a", "b"]);
  });

  it("clamps an out-of-range index", () => {
    expect(moveCard(seeded(), "a", "done", 99).order.done).toEqual(["a"]);
    expect(moveCard(seeded(), "c", "todo", -5).order.todo).toEqual(["c", "a", "b"]);
  });

  it("returns the same state when nothing changes or the card is unknown", () => {
    const state = seeded();
    expect(moveCard(state, "b", "todo", 1)).toBe(state);
    expect(moveCard(state, "nope", "done", 0)).toBe(state);
  });

  it("keeps every card in exactly one column", () => {
    const state = moveCard(moveCard(seeded(), "a", "review", 0), "d", "review", 0);
    expect(boardStateSchema.safeParse(state).success).toBe(true);
  });
});

describe("deleteCard", () => {
  it("removes the card from cards and from its column", () => {
    const state = deleteCard(seeded(), "b");
    expect(state.cards.b).toBeUndefined();
    expect(state.order.todo).toEqual(["a", "c"]);
  });

  it("ignores unknown ids", () => {
    const state = seeded();
    expect(deleteCard(state, "nope")).toBe(state);
  });
});
