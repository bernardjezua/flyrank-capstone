"use client";

import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { PlusIcon } from "lucide-react";

import { SortableCard } from "@/components/board/card-item";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  COLUMN_LABELS,
  type Card,
  type ColumnId,
} from "@/lib/board/types";
import { cn } from "@/lib/utils";

// Full class names so Tailwind can see them.
const STATUS_BAR: Record<ColumnId, string> = {
  backlog: "border-t-status-backlog",
  todo: "border-t-status-todo",
  "in-progress": "border-t-status-progress",
  review: "border-t-status-review",
  done: "border-t-status-done",
};

interface ColumnProps {
  id: ColumnId;
  cards: Card[];
  /** True until the saved board has been read; avoids flashing "No cards yet". */
  loading: boolean;
  className?: string;
  sectionRef: (element: HTMLElement | null) => void;
  onAdd: () => void;
  onEdit: (cardId: string) => void;
  onDelete: (cardId: string) => void;
  onMove: (cardId: string, toColumn: ColumnId, toIndex: number) => void;
}

export function Column({
  id,
  cards,
  loading,
  className,
  sectionRef,
  onAdd,
  onEdit,
  onDelete,
  onMove,
}: ColumnProps) {
  const label = COLUMN_LABELS[id];
  const headingId = `column-${id}-heading`;
  const { setNodeRef, isOver } = useDroppable({
    id,
    data: { type: "column" },
  });

  return (
    <section
      ref={sectionRef}
      tabIndex={-1}
      aria-labelledby={headingId}
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-t-4 border-border bg-muted p-3",
        STATUS_BAR[id],
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id={headingId} className="text-base font-semibold">
          {label}
        </h2>
        <Badge variant="outline">
          {cards.length}
          <span className="sr-only"> {cards.length === 1 ? "card" : "cards"}</span>
        </Badge>
      </div>

      <div
        ref={setNodeRef}
        className={cn(
          "flex min-h-16 flex-1 flex-col rounded-lg",
          isOver && "bg-accent",
        )}
      >
        <SortableContext
          items={cards.map((card) => card.id)}
          strategy={verticalListSortingStrategy}
        >
          {cards.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {cards.map((card, index) => (
                <SortableCard
                  key={card.id}
                  card={card}
                  column={id}
                  index={index}
                  count={cards.length}
                  onEdit={() => onEdit(card.id)}
                  onDelete={() => onDelete(card.id)}
                  onMove={(toColumn, toIndex) => onMove(card.id, toColumn, toIndex)}
                />
              ))}
            </ul>
          ) : loading ? null : (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No cards yet
            </p>
          )}
        </SortableContext>
      </div>

      <Button
        variant="outline"
        onClick={onAdd}
        disabled={loading}
        aria-label={`Add card to ${label}`}
      >
        <PlusIcon aria-hidden data-icon="inline-start" />
        Add card
      </Button>
    </section>
  );
}
