import { COLUMN_LABELS, type ColumnId } from "./types";

/** Text for the board's aria-live region. Titles are quoted: "Moved 'Fix nav' to Review." */

export function movedAcrossMessage(title: string, to: ColumnId): string {
  return `Moved '${title}' to ${COLUMN_LABELS[to]}.`;
}

export function reorderedMessage(
  title: string,
  column: ColumnId,
  position: number,
  total: number,
): string {
  return `Moved '${title}' to position ${position} of ${total} in ${COLUMN_LABELS[column]}.`;
}

export function addedMessage(title: string, column: ColumnId): string {
  return `Added '${title}' to ${COLUMN_LABELS[column]}.`;
}

export function updatedMessage(title: string): string {
  return `Updated '${title}'.`;
}

export function deletedMessage(title: string, column: ColumnId): string {
  return `Deleted '${title}' from ${COLUMN_LABELS[column]}.`;
}
