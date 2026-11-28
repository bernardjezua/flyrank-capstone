import {
  COLUMN_IDS,
  type BoardState,
  type CardInput,
  type ColumnId,
} from "./types";

export function emptyBoard(): BoardState {
  return {
    cards: {},
    order: {
      backlog: [],
      todo: [],
      "in-progress": [],
      review: [],
      done: [],
    },
  };
}

export function findColumn(
  state: BoardState,
  cardId: string,
): ColumnId | undefined {
  return COLUMN_IDS.find((column) => state.order[column].includes(cardId));
}

/** Appends a new card to the bottom of `column`. The id is supplied by the caller. */
export function addCard(
  state: BoardState,
  id: string,
  input: CardInput,
  column: ColumnId = "backlog",
): BoardState {
  return {
    cards: { ...state.cards, [id]: { id, ...input } },
    order: { ...state.order, [column]: [...state.order[column], id] },
  };
}

export function updateCard(
  state: BoardState,
  id: string,
  input: CardInput,
): BoardState {
  if (!(id in state.cards)) return state;
  return { ...state, cards: { ...state.cards, [id]: { id, ...input } } };
}

export function deleteCard(state: BoardState, id: string): BoardState {
  if (!(id in state.cards)) return state;
  const cards = { ...state.cards };
  delete cards[id];
  const order = { ...state.order };
  for (const column of COLUMN_IDS) {
    order[column] = state.order[column].filter((cardId) => cardId !== id);
  }
  return { cards, order };
}

/**
 * Moves a card to `toIndex` in `toColumn`. Works across columns and within one
 * (reordering). `toIndex` is the position in the destination column after the
 * card has been removed from its old spot, clamped to the column length.
 */
export function moveCard(
  state: BoardState,
  id: string,
  toColumn: ColumnId,
  toIndex: number,
): BoardState {
  const fromColumn = findColumn(state, id);
  if (fromColumn === undefined) return state;

  const without = state.order[fromColumn].filter((cardId) => cardId !== id);
  const destination = fromColumn === toColumn ? without : [...state.order[toColumn]];
  const index = Math.max(0, Math.min(toIndex, destination.length));
  destination.splice(index, 0, id);

  if (
    fromColumn === toColumn &&
    destination.every((cardId, i) => cardId === state.order[toColumn][i])
  ) {
    return state;
  }

  return {
    ...state,
    order: {
      ...state.order,
      [fromColumn]: without,
      [toColumn]: destination,
    },
  };
}
