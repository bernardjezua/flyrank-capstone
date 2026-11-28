export const COLUMN_IDS = [
  "backlog",
  "todo",
  "in-progress",
  "review",
  "done",
] as const;

export type ColumnId = (typeof COLUMN_IDS)[number];

export const COLUMN_LABELS: Record<ColumnId, string> = {
  backlog: "Backlog",
  todo: "To do",
  "in-progress": "In progress",
  review: "Review",
  done: "Done",
};

export const PRIORITIES = ["low", "med", "high"] as const;

export type Priority = (typeof PRIORITIES)[number];

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: "Low",
  med: "Medium",
  high: "High",
};

export interface Card {
  id: string;
  /** 1-120 characters. */
  title: string;
  description?: string;
  priority: Priority;
  /** Estimate in story points. */
  estimate?: number;
  sprintId: string;
}

/** Everything about a card the user edits; the id is assigned by the store. */
export type CardInput = Omit<Card, "id">;

export interface BoardState {
  cards: Record<string, Card>;
  /** Card ids per column, top to bottom. Each card appears exactly once. */
  order: Record<ColumnId, string[]>;
}

/**
 * Persistence boundary. localStorage today; a Supabase adapter can implement
 * the same interface later without touching the hook or the UI.
 */
export interface BoardStorage {
  /** Returns null when nothing valid is stored. */
  load(): BoardState | null;
  save(state: BoardState): void;
}
