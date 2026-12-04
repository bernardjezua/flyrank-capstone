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
} from "@dnd-kit/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, GripVertical, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import {
  useState,
  type KeyboardEventHandler,
  type MouseEventHandler,
  type ReactNode,
  type TouchEventHandler,
} from "react";
import { Controller, useForm } from "react-hook-form";

import { EmptyState } from "@/components/empty-state";
import { SprintHeader } from "@/components/sprints/sprint-header";
import { SprintSidebar } from "@/components/sprints/sprint-sidebar";
import { COLUMN_TOP, StatusDot } from "@/components/status";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { WorkspaceLoading } from "@/components/workspace/workspace-loading";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import {
  actions,
  nextStatus,
  STATUS_LABEL,
  STATUSES,
  taskFormSchema,
  useSprintwise,
  type State,
  type Status,
  type Task,
  type TaskFormValues,
} from "@/lib/sprintwise";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS = STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }));

// The pointer's position decides the column when there is one. Keyboard drags have
// no pointer, so they fall back to the column the card overlaps most.
const detectColumn: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length ? hits : rectIntersection(args);
};

// With the keyboard, Left and Right carry the card to the neighbouring column.
const moveBetweenColumns: KeyboardCoordinateGetter = (event, { context }) => {
  const { droppableRects, collisionRect } = context;
  if (!collisionRect || (event.code !== "ArrowLeft" && event.code !== "ArrowRight")) {
    return undefined;
  }
  event.preventDefault();
  const centre = collisionRect.left + collisionRect.width / 2;
  const here = STATUSES.findIndex((s) => {
    const r = droppableRects.get(s);
    return r && centre >= r.left && centre <= r.left + r.width;
  });
  const target = droppableRects.get(STATUSES[here + (event.code === "ArrowRight" ? 1 : -1)]);
  if (!target) return undefined;
  return {
    x: target.left + (target.width - collisionRect.width) / 2,
    y: target.top + 56,
  };
};

/** The board: your sprints on the left, five columns filling the rest. */
export function Board() {
  const data = useSprintwise();
  if (!data) {
    return <WorkspaceLoading label="Loading your board…" />;
  }
  return <BoardView data={data} />;
}

function BoardView({ data }: { data: State }) {
  const sprint =
    data.sprints.find((s) => s.id === data.activeSprintId) ?? data.sprints[0];

  return (
    <WorkspaceShell
      listLabel="Sprints"
      title={sprint?.name ?? "Board"}
      sidebar={(closeDrawer) => (
        <SprintSidebar
          data={data}
          selectedId={sprint?.id ?? null}
          onSelect={actions.setActiveSprint}
          onNavigate={closeDrawer}
          footer={
            <Link href="/sprints" className="font-semibold underline-offset-4 hover:underline">
              Manage sprints
            </Link>
          }
        />
      )}
    >
      {sprint ? (
        <SprintBoard data={data} sprintId={sprint.id} />
      ) : (
        <div className="flex flex-1 items-center justify-center p-6">
          <EmptyState
            title="No sprints yet"
            text="Plan a sprint to start filling the board."
            action={
              <Link href="/sprints/new" className={buttonVariants({ size: "lg" })}>
                Plan a sprint
              </Link>
            }
          />
        </div>
      )}
    </WorkspaceShell>
  );
}

function SprintBoard({ data, sprintId }: { data: State; sprintId: string }) {
  const sprint = data.sprints.find((s) => s.id === sprintId)!;
  const tasks = data.tasks.filter((t) => t.sprintId === sprint.id);
  const [announcement, setAnnouncement] = useState("");
  const [toDelete, setToDelete] = useState<Task | null>(null);
  const [dragging, setDragging] = useState<Task | null>(null);

  // A small movement threshold keeps clicks on the card's buttons working. Touch needs
  // a short press, so a swipe to scroll the columns still scrolls.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: moveBetweenColumns }),
  );

  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: { title: "", status: "todo" },
  });
  const { errors } = form.formState;

  function addTask(values: TaskFormValues) {
    actions.addTask(sprint.id, values);
    setAnnouncement(`Added “${values.title}” to ${STATUS_LABEL[values.status]}`);
    form.reset({ title: "", status: values.status });
    form.setFocus("title");
  }

  function move(task: Task, status: Status) {
    actions.moveTask(task.id, status);
    setAnnouncement(`Moved “${task.title}” to ${STATUS_LABEL[status]}`);
  }

  function remove(task: Task) {
    actions.deleteTask(task.id);
    setAnnouncement(`Deleted “${task.title}”`);
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    setDragging(null);
    const task = tasks.find((t) => t.id === active.id);
    const status = STATUSES.find((s) => s === over?.id);
    if (task && status && status !== task.status) move(task, status);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SprintHeader data={data} sprint={sprint} current="board">
        <form
          onSubmit={form.handleSubmit(addTask)}
          noValidate
          className="grid gap-3 sm:grid-cols-[1fr_11rem_auto] sm:items-start"
        >
          <Field label="New task" error={errors.title?.message}>
            {(control) => (
              <Input
                {...control}
                {...form.register("title")}
                placeholder="What needs doing?"
                autoComplete="off"
              />
            )}
          </Field>
          <Controller
            control={form.control}
            name="status"
            render={({ field }) => (
              <Field label="Column">
                {(control) => (
                  <Select
                    {...control}
                    name={field.name}
                    value={field.value}
                    onValueChange={field.onChange}
                    options={STATUS_OPTIONS}
                  />
                )}
              </Field>
            )}
          />
          {/* Label-height spacer keeps the button level with the inputs. */}
          <div className="flex flex-col gap-1.5">
            <span aria-hidden className="hidden text-sm sm:block">
              &nbsp;
            </span>
            <Button type="submit">
              <Plus aria-hidden />
              Add task
            </Button>
          </div>
        </form>
      </SprintHeader>

      <DndContext
        sensors={sensors}
        collisionDetection={detectColumn}
        onDragStart={({ active }) => setDragging(tasks.find((t) => t.id === active.id) ?? null)}
        onDragEnd={onDragEnd}
        onDragCancel={() => setDragging(null)}
        accessibility={{
          screenReaderInstructions: {
            draggable:
              "To pick up a task, press Space. Use the left and right arrow keys to choose a column, Space to drop it, or Escape to cancel.",
          },
          announcements: {
            onDragStart: ({ active }) =>
              `Picked up “${tasks.find((t) => t.id === active.id)?.title}”.`,
            onDragOver: ({ over }) =>
              over ? `Over ${STATUS_LABEL[over.id as Status]}.` : undefined,
            // The status region below announces the move once, after the drop.
            onDragEnd: () => undefined,
            onDragCancel: () => "Move cancelled.",
          },
        }}
      >
        <div
          role="region"
          aria-label="Board columns"
          tabIndex={0}
          className="relative flex min-h-0 flex-1 snap-x snap-mandatory gap-3 overflow-x-auto p-3 sm:px-5 lg:grid lg:grid-cols-5 lg:overflow-x-visible"
        >
          {STATUSES.map((status) => {
            const inColumn = tasks.filter((t) => t.status === status);
            return (
              <Column key={status} status={status} count={inColumn.length}>
                {inColumn.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onMove={move}
                    onDelete={setToDelete}
                    isDragging={dragging?.id === task.id}
                  />
                ))}
              </Column>
            );
          })}
        </div>
        <DragOverlay>
          {dragging && (
            <div className="rotate-2 cursor-grabbing rounded-xl border border-border bg-card p-2.5 pl-8 shadow-xl">
              <p className="text-sm break-words">{dragging.title}</p>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => !open && setToDelete(null)}
        title="Delete this task?"
        description={`“${toDelete?.title ?? ""}” will be removed from the board. This can't be undone.`}
        confirmLabel="Delete task"
        onConfirm={() => {
          if (toDelete) remove(toDelete);
        }}
      />

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}

function Column({
  status,
  count,
  children,
}: {
  status: Status;
  count: number;
  children: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const headingId = `col-${status}`;
  return (
    <section
      ref={setNodeRef}
      aria-labelledby={headingId}
      className={cn(
        "flex min-h-0 w-72 shrink-0 snap-start flex-col gap-3 rounded-2xl border-t-4 bg-muted p-3 transition-shadow lg:w-auto",
        COLUMN_TOP[status],
        isOver && "ring-2 ring-ring",
      )}
    >
      <h3 className="flex items-center gap-2 px-1 text-sm">
        <StatusDot status={status} />
        <span id={headingId}>{STATUS_LABEL[status]}</span>
        <span className="ml-auto text-sm font-medium text-muted-foreground tabular-nums">
          {count}
          <span className="sr-only"> tasks</span>
        </span>
      </h3>
      {count === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">
          {isOver ? "Drop here" : "Nothing here"}
        </p>
      ) : (
        <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">{children}</ul>
      )}
    </section>
  );
}

function TaskCard({
  task,
  onMove,
  onDelete,
  isDragging,
}: {
  task: Task;
  onMove: (task: Task, status: Status) => void;
  onDelete: (task: Task) => void;
  isDragging: boolean;
}) {
  const { attributes, listeners, setNodeRef } = useDraggable({ id: task.id });
  const prev = nextStatus(task.status, -1);
  const next = nextStatus(task.status, 1);
  return (
    <li
      ref={setNodeRef}
      // Mouse and touch can pick the card up from anywhere on it.
      onMouseDown={listeners?.onMouseDown as MouseEventHandler | undefined}
      onTouchStart={listeners?.onTouchStart as TouchEventHandler | undefined}
      className={cn(
        "group/card relative flex cursor-grab flex-col gap-2 rounded-xl border border-hairline bg-card p-2.5 pl-8 shadow-sm",
        isDragging && "opacity-40",
      )}
    >
      {/* The keyboard way to drag: Space to pick up, arrows to change column, Space to drop. */}
      <button
        type="button"
        {...attributes}
        onKeyDown={listeners?.onKeyDown as KeyboardEventHandler | undefined}
        aria-label={`Drag “${task.title}”`}
        className="absolute top-1.5 left-1 inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent"
      >
        <GripVertical aria-hidden className="size-4" />
      </button>

      {/* Shown on hover or focus. Touch screens cannot hover, so it is always visible there. */}
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={() => onDelete(task)}
        aria-label={`Delete “${task.title}”`}
        className="absolute top-1 right-1 size-7 text-muted-foreground opacity-0 transition-opacity group-focus-within/card:opacity-100 group-hover/card:opacity-100 hover:text-destructive focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
      >
        <Trash2 aria-hidden />
      </Button>

      <p className="pr-6 text-sm break-words">{task.title}</p>
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="secondary"
          size="icon-sm"
          disabled={!prev}
          onClick={() => prev && onMove(task, prev)}
          aria-label={prev ? `Move “${task.title}” to ${STATUS_LABEL[prev]}` : "Already first column"}
        >
          <ArrowLeft aria-hidden />
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="icon-sm"
          disabled={!next}
          onClick={() => next && onMove(task, next)}
          aria-label={next ? `Move “${task.title}” to ${STATUS_LABEL[next]}` : "Already last column"}
        >
          <ArrowRight aria-hidden />
        </Button>
      </div>
    </li>
  );
}
