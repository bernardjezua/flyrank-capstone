"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { EllipsisVerticalIcon, GripVerticalIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  COLUMN_IDS,
  COLUMN_LABELS,
  PRIORITY_LABELS,
  type Card,
  type ColumnId,
  type Priority,
} from "@/lib/board/types";
import { cn } from "@/lib/utils";

const PRIORITY_VARIANT = {
  low: "outline",
  med: "secondary",
  high: "destructive",
} as const satisfies Record<Priority, "outline" | "secondary" | "destructive">;

export const cardHandleId = (cardId: string) => `card-handle-${cardId}`;
export const cardMenuId = (cardId: string) => `card-menu-${cardId}`;

/** The visual card. Also used (without controls) as the drag overlay. */
export function CardView({
  card,
  className,
  leading,
  trailing,
}: {
  card: Card;
  className?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-1 rounded-lg border border-border bg-card p-2 text-card-foreground",
        className,
      )}
    >
      {leading}
      <div className="min-w-0 flex-1 py-1">
        <h3 className="text-sm font-medium break-words">{card.title}</h3>
        {card.description ? (
          <p className="mt-1 line-clamp-3 text-sm break-words text-muted-foreground">
            {card.description}
          </p>
        ) : null}
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant={PRIORITY_VARIANT[card.priority]}>
            {PRIORITY_LABELS[card.priority]}
          </Badge>
          {card.estimate !== undefined ? (
            <span>
              {card.estimate} {card.estimate === 1 ? "pt" : "pts"}
            </span>
          ) : null}
          <span>{card.sprintId}</span>
        </div>
      </div>
      {trailing}
    </div>
  );
}

interface SortableCardProps {
  card: Card;
  column: ColumnId;
  index: number;
  count: number;
  onEdit: () => void;
  onDelete: () => void;
  /** Moves through the menu (no dragging). `Infinity` as the index means "bottom". */
  onMove: (toColumn: ColumnId, toIndex: number) => void;
}

export function SortableCard({
  card,
  column,
  index,
  count,
  onEdit,
  onDelete,
  onMove,
}: SortableCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card.id, data: { type: "card", column } });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(isDragging && "opacity-40")}
    >
      <CardView
        card={card}
        leading={
          <Button
            ref={setActivatorNodeRef}
            id={cardHandleId(card.id)}
            variant="ghost"
            size="icon-sm"
            className="touch-none cursor-grab"
            aria-label={`Drag ${card.title}`}
            {...attributes}
            {...listeners}
          >
            <GripVerticalIcon aria-hidden />
          </Button>
        }
        trailing={
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  id={cardMenuId(card.id)}
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Actions for ${card.title}`}
                />
              }
            >
              <EllipsisVerticalIcon aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onEdit}>Edit</DropdownMenuItem>
              <DropdownMenuItem
                disabled={index === 0}
                onClick={() => onMove(column, index - 1)}
              >
                Move up
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={index === count - 1}
                onClick={() => onMove(column, index + 1)}
              >
                Move down
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {COLUMN_IDS.filter((id) => id !== column).map((id) => (
                <DropdownMenuItem
                  key={id}
                  onClick={() => onMove(id, Infinity)}
                >
                  Move to {COLUMN_LABELS[id]}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={onDelete}>
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />
    </li>
  );
}
