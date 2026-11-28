import { emptyBoard } from "./actions";
import type { BoardState, BoardStorage } from "./types";

export interface BoardStore {
  /** Loads from storage on first call, then returns the same object until it changes. */
  getState(): BoardState;
  update(updater: (state: BoardState) => BoardState): void;
  subscribe(listener: () => void): () => void;
}

/**
 * Framework-free store: holds the board, persists every change through
 * `storage` and notifies subscribers. `useBoardStore` wraps this for React.
 */
export function createBoardStore(storage: BoardStorage): BoardStore {
  let state: BoardState | null = null;
  const listeners = new Set<() => void>();

  const getState = (): BoardState => {
    if (state === null) state = storage.load() ?? emptyBoard();
    return state;
  };

  return {
    getState,
    update(updater) {
      const current = getState();
      const next = updater(current);
      if (next === current) return;
      state = next;
      storage.save(next);
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
