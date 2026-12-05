"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  rectIntersection,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type KeyboardCoordinateGetter,
  type Modifier,
} from "@dnd-kit/core";
import { GripVertical, RotateCcw } from "lucide-react";
import { createPortal } from "react-dom";
import {
  useEffect,
  useMemo,
  useState,
  type KeyboardEventHandler,
  type MouseEventHandler,
  type ReactNode,
  type TouchEventHandler,
} from "react";

import { COLUMN_TOP, StatusDot } from "@/components/status";
import { Button } from "@/components/ui/button";
import { STATUS_LABEL, STATUSES, type Status } from "@/lib/sprint-data";
import { cn } from "@/lib/utils";

type Card = { id: string; title: string; status: Status };

const START: Card[] = [
  { id: "a", title: "Import last sprint's leftovers", status: "backlog" },
  { id: "b", title: "Plan the retro", status: "todo" },
  { id: "c", title: "Draft the demo script", status: "todo" },
  { id: "d", title: "Write the sprint goal", status: "progress" },
  { id: "e", title: "Review board column spacing", status: "review" },
  { id: "f", title: "Draft onboarding copy", status: "done" },
  { id: "g", title: "Wire up the chat route", status: "done" },
];

const isStatus = (id: unknown): id is Status => STATUSES.includes(id as Status);

// Only the columns are drop targets here, so a drop always means "move to this column".
const detectColumn: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return (hits.length ? hits : rectIntersection(args)).filter((c) => isStatus(c.id));
};

// With the keyboard, Left and Right carry the card to the neighbouring column.
const moveBetweenColumns: KeyboardCoordinateGetter = (event, { context }) => {
  const { droppableRects, collisionRect } = context;
  if (!collisionRect || (event.code !== "ArrowLeft" && event.code !== "ArrowRight")) return undefined;
  event.preventDefault();
  const centre = collisionRect.left + collisionRect.width / 2;
  const here = STATUSES.findIndex((s) => {
    const r = droppableRects.get(s);
    return r && centre >= r.left && centre <= r.left + r.width;
  });
  const target = droppableRects.get(STATUSES[here + (event.code === "ArrowRight" ? 1 : -1)]);
  if (!target) return undefined;
  return { x: target.left + (target.width - collisionRect.width) / 2, y: target.top + 56 };
};

/**
 * The dragged copy is a DragOverlay (as on /board) portaled to the body: the landing page animates
 * its sections with a transform, which would throw a fixed-position copy off the pointer anywhere
 * else. It is held inside the columns area, so it cannot be dragged out past the edge of the demo.
 * The box is measured once when the drag starts, so scrolling the page mid-drag does not move the
 * limits. This is for the pointer: a keyboard drag jumps straight to a column, which may be
 * scrolled out of view on a phone.
 */
function keepInside(limits: DOMRect | null): Modifier {
  return ({ transform, draggingNodeRect, activatorEvent }) => {
    if (!limits || !draggingNodeRect || activatorEvent instanceof KeyboardEvent) return transform;
    const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, Math.min(min, 0)), Math.max(max, 0));
    return {
      ...transform,
      x: clamp(transform.x, limits.left - draggingNodeRect.left, limits.right - draggingNodeRect.right),
      y: clamp(transform.y, limits.top - draggingNodeRect.top, limits.bottom - draggingNodeRect.bottom),
    };
  };
}

/**
 * A playable copy of the board for the landing page. State lives in this
 * component only: nothing is saved, so visitors can poke at it freely.
 * Cards move by dragging, exactly like the real board.
 */
export function LiveBoardDemo() {
  const [cards, setCards] = useState(START);
  const [announcement, setAnnouncement] = useState("");
  const [area, setArea] = useState<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState<Card | null>(null);
  const [box, setBox] = useState<DOMRect | null>(null);
  const modifiers = useMemo(() => [keepInside(box)], [box]);

  // While a card is held the page must stay put: a finger or wheel moving the page under the
  // pointer would scroll the visitor down the page and drag the card away from where they aim.
  // The listeners are non-passive so they can cancel the scroll; they exist only during a drag.
  useEffect(() => {
    if (!dragging) return;
    const stop = (event: Event) => event.preventDefault();
    window.addEventListener("touchmove", stop, { passive: false });
    window.addEventListener("wheel", stop, { passive: false });
    return () => {
      window.removeEventListener("touchmove", stop);
      window.removeEventListener("wheel", stop);
    };
  }, [dragging]);

  // A small movement threshold keeps clicks working; touch needs a short press so a swipe still scrolls.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: moveBetweenColumns }),
  );

  const done = cards.filter((c) => c.status === "done").length;
  const percent = Math.round((done / cards.length) * 100);

  function onDragEnd({ active, over }: DragEndEvent) {
    setDragging(null);
    const card = cards.find((c) => c.id === active.id);
    if (!card || !over || !isStatus(over.id) || over.id === card.status) return;
    const status = over.id;
    setCards((all) => all.map((c) => (c.id === card.id ? { ...c, status } : c)));
    setAnnouncement(`Moved “${card.title}” to ${STATUS_LABEL[status]}`);
  }

  return (
    <figure className="overflow-hidden rounded-3xl border border-border bg-card shadow-2xl">
      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-hairline bg-muted px-4 py-3">
        <span aria-hidden className="flex gap-1.5">
          <span className="size-3 rounded-full bg-destructive" />
          <span className="size-3 rounded-full bg-status-progress" />
          <span className="size-3 rounded-full bg-status-done" />
        </span>
        <span className="text-sm font-semibold">Example sprint · live demo</span>
        <span className="ml-auto flex items-center gap-3">
          <span className="hidden text-sm text-muted-foreground sm:inline">Drag a card to another column</span>
          <span className="text-sm font-semibold tabular-nums">
            {done} of {cards.length} done
          </span>
          <span
            role="progressbar"
            aria-label="Demo progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="hidden h-2 w-24 overflow-hidden rounded-full bg-secondary sm:block"
          >
            <span
              className="block h-full rounded-full bg-status-done transition-[width] duration-500"
              style={{ width: `${percent}%` }}
            />
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Reset the demo"
            onClick={() => {
              setCards(START);
              setAnnouncement("Demo reset");
            }}
          >
            <RotateCcw aria-hidden />
          </Button>
        </span>
      </figcaption>

      <DndContext
        id="live-board-demo"
        sensors={sensors}
        collisionDetection={detectColumn}
        modifiers={modifiers}
        autoScroll={false}
        onDragStart={({ active }) => {
          setBox(area?.getBoundingClientRect() ?? null);
          setDragging(cards.find((c) => c.id === active.id) ?? null);
        }}
        onDragEnd={onDragEnd}
        onDragCancel={() => setDragging(null)}
        accessibility={{
          screenReaderInstructions: {
            draggable:
              "To pick up a task, press Space. Use the left and right arrow keys to choose a column, Space to drop it, or Escape to cancel.",
          },
          announcements: {
            onDragStart: ({ active }) => `Picked up “${cards.find((c) => c.id === active.id)?.title}”.`,
            onDragOver: ({ over }) => (over && isStatus(over.id) ? `Over ${STATUS_LABEL[over.id]}.` : undefined),
            // The status region below announces the move once, after the drop.
            onDragEnd: () => undefined,
            onDragCancel: () => "Move cancelled.",
          },
        }}
      >
        <div
          ref={setArea}
          role="region"
          aria-label="Demo board columns"
          tabIndex={0}
          className="relative flex snap-x snap-mandatory gap-3 overflow-x-auto p-3 sm:p-4 lg:grid lg:grid-cols-5 lg:overflow-visible"
        >
          {STATUSES.map((status) => {
            const inColumn = cards.filter((c) => c.status === status);
            return (
              <DemoColumn key={status} status={status} count={inColumn.length}>
                {inColumn.map((card) => (
                  <DemoCard key={card.id} card={card} isDragging={dragging?.id === card.id} />
                ))}
              </DemoColumn>
            );
          })}
        </div>
        {area &&
          createPortal(
            <DragOverlay>
              {dragging && (
                <div className="cursor-grabbing rounded-xl border border-border bg-card p-3 pl-9 text-sm shadow-xl">
                  <span className="break-words">{dragging.title}</span>
                </div>
              )}
            </DragOverlay>,
            document.body,
          )}
      </DndContext>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </figure>
  );
}

function DemoColumn({ status, count, children }: { status: Status; count: number; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex min-h-72 w-64 shrink-0 snap-start flex-col gap-3 rounded-2xl border-t-4 bg-muted p-3 transition-shadow lg:w-auto",
        COLUMN_TOP[status],
        isOver && "ring-2 ring-ring",
      )}
    >
      <p className="flex items-center gap-2 px-1 font-semibold">
        <StatusDot status={status} />
        {STATUS_LABEL[status]}
        <span className="ml-auto text-sm font-medium text-muted-foreground tabular-nums">{count}</span>
      </p>
      <ul className="flex flex-col gap-2">{children}</ul>
    </div>
  );
}

function DemoCard({ card, isDragging }: { card: Card; isDragging: boolean }) {
  const { attributes, listeners, setNodeRef } = useDraggable({ id: card.id });
  return (
    <li
      ref={setNodeRef}
      // Mouse and touch can pick the card up from anywhere on it; the grip is the keyboard way.
      onMouseDown={listeners?.onMouseDown as MouseEventHandler | undefined}
      onTouchStart={listeners?.onTouchStart as TouchEventHandler | undefined}
      className={cn(
        "relative flex cursor-grab rounded-xl border border-hairline bg-card p-3 pl-9 text-sm shadow-sm motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 motion-safe:duration-300",
        isDragging && "opacity-40",
      )}
    >
      <button
        type="button"
        {...attributes}
        onKeyDown={listeners?.onKeyDown as KeyboardEventHandler | undefined}
        aria-label={`Drag “${card.title}”`}
        className="absolute top-2 left-1.5 inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent"
      >
        <GripVertical aria-hidden className="size-4" />
      </button>
      <span className="break-words">{card.title}</span>
    </li>
  );
}
