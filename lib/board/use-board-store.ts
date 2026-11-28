import { useCallback, useMemo, useSyncExternalStore } from "react";

import {
  addCard,
  deleteCard,
  emptyBoard,
  moveCard,
  updateCard,
} from "./actions";
import { createBoardStore } from "./store";
import { localStorageStorage } from "./storage";
import type { BoardState, BoardStorage, CardInput, ColumnId } from "./types";

const EMPTY_BOARD = emptyBoard();

export interface UseBoardStore {
  board: BoardState;
  /** False during server render and the first client render; the board is empty until then. */
  hydrated: boolean;
  /** Adds a card to the bottom of `column` and returns its new id. */
  addCard(input: CardInput, column: ColumnId): string;
  updateCard(id: string, input: CardInput): void;
  deleteCard(id: string): void;
  /** Returns false when the card was already at that position. */
  moveCard(id: string, toColumn: ColumnId, toIndex: number): boolean;
}

/**
 * Pass a different `storage` (e.g. a Supabase adapter) to change where the
 * board lives. It must be a stable reference: a new object each render would
 * recreate the store.
 */
export function useBoardStore(
  storage: BoardStorage = localStorageStorage,
): UseBoardStore {
  const store = useMemo(() => createBoardStore(storage), [storage]);

  // The server snapshot is null: storage does not exist there.
  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getState,
    () => null,
  );

  return {
    board: snapshot ?? EMPTY_BOARD,
    hydrated: snapshot !== null,
    addCard: useCallback(
      (input, column) => {
        const id = crypto.randomUUID();
        store.update((state) => addCard(state, id, input, column));
        return id;
      },
      [store],
    ),
    updateCard: useCallback(
      (id, input) => store.update((state) => updateCard(state, id, input)),
      [store],
    ),
    deleteCard: useCallback(
      (id) => store.update((state) => deleteCard(state, id)),
      [store],
    ),
    moveCard: useCallback(
      (id, toColumn, toIndex) =>
        store.update((state) => moveCard(state, id, toColumn, toIndex)),

      [store],
    ),
  };
}
