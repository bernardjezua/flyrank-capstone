import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { boardStateSchema } from "@/lib/board/schema";
import { STORAGE_KEY, localStorageStorage } from "@/lib/board/storage";
import { createBoardStore } from "@/lib/board/store";
import { addCard, emptyBoard } from "@/lib/board/actions";
import type { BoardState, BoardStorage, CardInput } from "@/lib/board/types";
import { useBoardStore } from "@/lib/board/use-board-store";

const input = (title: string): CardInput => ({
  title,
  priority: "med",
  sprintId: "S-1",
});

function memoryStorage(initial: BoardState | null = null): BoardStorage & {
  saved: BoardState | null;
} {
  const storage = {
    saved: initial,
    load: () => storage.saved,
    save: (state: BoardState) => {
      storage.saved = state;
    },
  };
  return storage;
}

describe("useBoardStore", () => {
  it("adds, edits, moves, reorders and deletes cards", () => {
    const storage = memoryStorage();
    const { result } = renderHook(() => useBoardStore(storage));
    expect(result.current.hydrated).toBe(true);

    let first = "";
    let second = "";
    act(() => {
      first = result.current.addCard(input("First"), "todo");
      second = result.current.addCard(input("Second"), "todo");
    });
    expect(result.current.board.order.todo).toEqual([first, second]);

    act(() => result.current.updateCard(first, { ...input("First!"), estimate: 3 }));
    expect(result.current.board.cards[first]).toMatchObject({
      title: "First!",
      estimate: 3,
    });

    act(() => result.current.moveCard(first, "review", 0));
    expect(result.current.board.order.todo).toEqual([second]);
    expect(result.current.board.order.review).toEqual([first]);

    act(() => result.current.addCard(input("Third"), "todo"));
    act(() => result.current.moveCard(second, "todo", 1));
    expect(result.current.board.order.todo.at(-1)).toBe(second);

    act(() => result.current.deleteCard(second));
    expect(result.current.board.cards[second]).toBeUndefined();
    expect(result.current.board.order.todo).toHaveLength(1);
  });
});

describe("persistence", () => {
  it("saves every change and a new store restores the same order (reload)", () => {
    const storage = memoryStorage();
    const store = createBoardStore(storage);
    store.update((s) => addCard(s, "a", input("A"), "todo"));
    store.update((s) => addCard(s, "b", input("B"), "todo"));
    store.update((s) => addCard(s, "c", input("C"), "done"));

    const reloaded = createBoardStore(storage).getState();
    expect(reloaded.order.todo).toEqual(["a", "b"]);
    expect(reloaded.order.done).toEqual(["c"]);
    expect(reloaded).toEqual(store.getState());
  });

  it("notifies subscribers once per change and stops after unsubscribe", () => {
    const store = createBoardStore(memoryStorage());
    let calls = 0;
    const unsubscribe = store.subscribe(() => calls++);
    store.update((s) => addCard(s, "a", input("A")));
    store.update((s) => s); // no change, no notification
    expect(calls).toBe(1);
    unsubscribe();
    store.update((s) => addCard(s, "b", input("B")));
    expect(calls).toBe(1);
  });

  it("returns a stable snapshot between changes", () => {
    const store = createBoardStore(memoryStorage());
    expect(store.getState()).toBe(store.getState());
  });
});

describe("localStorageStorage", () => {
  beforeEach(() => window.localStorage.clear());

  it("round-trips a board through localStorage", () => {
    const board = addCard(emptyBoard(), "a", { ...input("A"), estimate: 2 }, "review");
    localStorageStorage.save(board);
    expect(boardStateSchema.safeParse(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!)).success).toBe(true);
    expect(localStorageStorage.load()).toEqual(board);
  });

  it("returns null when nothing is saved", () => {
    expect(localStorageStorage.load()).toBeNull();
  });

  it("returns null for corrupt JSON", () => {
    window.localStorage.setItem(STORAGE_KEY, "{not json");
    expect(localStorageStorage.load()).toBeNull();
  });

  it("returns null for data that fails validation or is inconsistent", () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ cards: {}, order: {} }));
    expect(localStorageStorage.load()).toBeNull();

    const broken = addCard(emptyBoard(), "a", input("A"));
    broken.order.backlog = ["a", "a"]; // listed twice
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(broken));
    expect(localStorageStorage.load()).toBeNull();
  });

  it("starts an empty board when storage is corrupt", () => {
    window.localStorage.setItem(STORAGE_KEY, "garbage");
    expect(createBoardStore(localStorageStorage).getState()).toEqual(emptyBoard());
  });
});
