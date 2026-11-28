"use client";

import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragStartEvent,
  type ScreenReaderInstructions,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  CardView,
  cardHandleId,
  cardMenuId,
} from "@/components/board/card-item";
import { CardFormDialog } from "@/components/board/card-form-dialog";
import { Column } from "@/components/board/column";
import { DeleteCardDialog } from "@/components/board/delete-card-dialog";
import { findColumn } from "@/lib/board/actions";
import {
  addedMessage,
  deletedMessage,
  movedAcrossMessage,
  reorderedMessage,
  updatedMessage,
} from "@/lib/board/messages";
import { toFormValues, type CardFormValues } from "@/lib/board/schema";
import {
  COLUMN_IDS,
  COLUMN_LABELS,
  type CardInput,
  type ColumnId,
} from "@/lib/board/types";
import { useBoardStore } from "@/lib/board/use-board-store";

type FormTarget =
  | { mode: "add"; column: ColumnId }
  | { mode: "edit"; cardId: string };

const EMPTY_FORM: CardFormValues = {
  title: "",
  description: "",
  priority: "med",
  estimate: "",
  sprintId: "",
};

const isColumnId = (id: string): id is ColumnId =>
  (COLUMN_IDS as readonly string[]).includes(id);

const screenReaderInstructions: ScreenReaderInstructions = {
  draggable:
    "To pick up a card, press space or enter. While dragging, use the arrow keys to move it, space or enter to drop it, and escape to cancel.",
};

export function Board() {
  const { board, hydrated, addCard, updateCard, deleteCard, moveCard } =
    useBoardStore();

  // One live region for every outcome. A new key makes screen readers re-read repeats.
  const [announcement, setAnnouncement] = useState({ text: "", key: 0 });
  const announce = useCallback(
    (text: string) =>
      setAnnouncement((previous) => ({ text, key: previous.key + 1 })),
    [],
  );

  const [form, setForm] = useState<{ target: FormTarget; open: boolean } | null>(
    null,
  );
  const [pendingDelete, setPendingDelete] = useState<{
    cardId: string;
    title: string;
    column: ColumnId;
    open: boolean;
    /** True once the user confirmed, as opposed to cancelling. */
    deleted: boolean;
  } | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const sections = useRef<Partial<Record<ColumnId, HTMLElement | null>>>({});

  // A moved card can remount in a new column; put focus back on its control.
  const pendingFocusId = useRef<string | null>(null);
  useEffect(() => {
    if (pendingFocusId.current === null) return;
    document.getElementById(pendingFocusId.current)?.focus();
    pendingFocusId.current = null;
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const titleOf = (id: string | number) =>
    board.cards[String(id)]?.title ?? "card";
  const describeTarget = (id: string | number) => {
    const key = String(id);
    if (isColumnId(key)) return `column ${COLUMN_LABELS[key]}`;
    const column = findColumn(board, key);
    return `'${titleOf(key)}'${column ? ` in ${COLUMN_LABELS[column]}` : ""}`;
  };

  // Drag start/over/cancel are spoken by dnd-kit's own live region. The result
  // of a drop is announced by ours, in the same words as a menu move.
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up '${titleOf(active.id)}'.`,
    onDragOver: ({ active, over }) =>
      over && over.id !== active.id
        ? `'${titleOf(active.id)}' is over ${describeTarget(over.id)}.`
        : undefined,
    onDragEnd: () => undefined,
    onDragCancel: ({ active }) =>
      `Cancelled. '${titleOf(active.id)}' was not moved.`,
  };

  /** Single path for every move, dragged or from the menu. */
  const move = (
    cardId: string,
    toColumn: ColumnId,
    toIndex: number,
    focusId: string,
  ) => {
    const card = board.cards[cardId];
    const from = findColumn(board, cardId);
    if (!card || !from) return;

    const toLength = board.order[toColumn].length;
    const maxIndex = from === toColumn ? toLength - 1 : toLength;
    const index = Math.max(0, Math.min(toIndex, maxIndex));

    pendingFocusId.current = focusId;
    if (!moveCard(cardId, toColumn, index)) {
      pendingFocusId.current = null;
      return;
    }
    announce(
      from === toColumn
        ? reorderedMessage(card.title, toColumn, index + 1, toLength)
        : movedAcrossMessage(card.title, toColumn),
    );
  };

  const handleDragStart = ({ active }: DragStartEvent) =>
    setActiveId(String(active.id));

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null);
    if (!over) return;
    const cardId = String(active.id);
    const overId = String(over.id);

    if (isColumnId(overId)) {
      move(cardId, overId, Infinity, cardHandleId(cardId));
      return;
    }
    const overColumn = findColumn(board, overId);
    if (!overColumn) return;
    move(
      cardId,
      overColumn,
      board.order[overColumn].indexOf(overId),
      cardHandleId(cardId),
    );
  };

  const openAdd = (column: ColumnId) =>
    setForm({ target: { mode: "add", column }, open: true });
  const openEdit = (cardId: string) =>
    setForm({ target: { mode: "edit", cardId }, open: true });

  const submitForm = (input: CardInput) => {
    if (!form) return;
    if (form.target.mode === "add") {
      addCard(input, form.target.column);
      announce(addedMessage(input.title, form.target.column));
    } else {
      updateCard(form.target.cardId, input);
      announce(updatedMessage(input.title));
    }
    setForm({ ...form, open: false });
  };

  const requestDelete = (cardId: string) => {
    const card = board.cards[cardId];
    const column = findColumn(board, cardId);
    if (card && column) {
      setPendingDelete({
        cardId,
        title: card.title,
        column,
        open: true,
        deleted: false,
      });
    }
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    deleteCard(pendingDelete.cardId);
    announce(deletedMessage(pendingDelete.title, pendingDelete.column));
    setPendingDelete({ ...pendingDelete, open: false, deleted: true });
  };

  const activeCard = activeId ? board.cards[activeId] : undefined;
  const editing =
    form?.target.mode === "edit" ? board.cards[form.target.cardId] : undefined;

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        accessibility={{ announcements, screenReaderInstructions }}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        {/* Below md: a focusable, horizontally scrolling strip that snaps to columns. */}
        <div
          role="region"
          aria-label="Sprint board"
          tabIndex={0}
          className="relative -mx-4 snap-x snap-mandatory overflow-x-auto px-4 pb-2 scroll-px-4 md:mx-0 md:snap-none md:overflow-visible md:px-0"
        >
          <div className="flex items-stretch gap-4 md:grid md:grid-cols-3 xl:grid-cols-5">
            {COLUMN_IDS.map((id) => (
              <Column
                key={id}
                id={id}
                className="w-[85%] max-w-80 shrink-0 snap-start md:w-auto md:max-w-none"
                loading={!hydrated}
                cards={board.order[id].map((cardId) => board.cards[cardId])}
                sectionRef={(element) => {
                  sections.current[id] = element;
                }}
                onAdd={() => openAdd(id)}
                onEdit={openEdit}
                onDelete={requestDelete}
                onMove={(cardId, toColumn, toIndex) =>
                  move(cardId, toColumn, toIndex, cardMenuId(cardId))
                }
              />
            ))}
          </div>
        </div>
        <DragOverlay>
          {activeCard ? (
            <CardView card={activeCard} className="shadow-lg" />
          ) : null}
        </DragOverlay>
      </DndContext>

      {form ? (
        <CardFormDialog
          open={form.open}
          onOpenChange={(open) => setForm({ ...form, open })}
          heading={
            form.target.mode === "add"
              ? `Add card to ${COLUMN_LABELS[form.target.column]}`
              : "Edit card"
          }
          description={
            form.target.mode === "add"
              ? "Title and sprint ID are required."
              : "Update the details of this card."
          }
          submitLabel={form.target.mode === "add" ? "Add card" : "Save changes"}
          defaultValues={editing ? toFormValues(editing) : EMPTY_FORM}
          onSubmit={submitForm}
        />
      ) : null}

      {pendingDelete ? (
        <DeleteCardDialog
          open={pendingDelete.open}
          onOpenChange={(open) => setPendingDelete({ ...pendingDelete, open })}
          cardTitle={pendingDelete.title}
          onConfirm={confirmDelete}
          onCloseComplete={() => {
            // The card is gone, so focus the column it was in.
            if (pendingDelete.deleted) sections.current[pendingDelete.column]?.focus();
          }}
        />
      ) : null}

      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        <p key={announcement.key}>{announcement.text}</p>
      </div>
    </>
  );
}
