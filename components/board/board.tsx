"use client";

import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { AddTaskForm } from "@/components/board/add-task-form";
import { Button } from "@/components/ui/button";
import {
  addTask,
  columnLabel,
  COLUMNS,
  moveTask,
  removeTask,
  type ColumnId,
  type Task,
  type TaskFormValues,
} from "@/lib/board";
import { updateTasks, useTasks } from "@/lib/board-store";

// Full class names so Tailwind can see them at build time.
const BADGE_CLASS: Record<ColumnId, string> = {
  backlog: "bg-status-backlog text-status-backlog-foreground",
  todo: "bg-status-todo text-status-todo-foreground",
  progress: "bg-status-progress text-status-progress-foreground",
  review: "bg-status-review text-status-review-foreground",
  done: "bg-status-done text-status-done-foreground",
};

export function Board() {
  const tasks = useTasks();
  const [message, setMessage] = useState("");
  // Selectors to try, in order, once the next render has put the DOM in place.
  const pendingFocus = useRef<string[] | null>(null);

  useEffect(() => {
    const selectors = pendingFocus.current;
    pendingFocus.current = null;
    for (const selector of selectors ?? []) {
      const element = document.querySelector<HTMLElement>(selector);
      if (element) {
        element.focus();
        break;
      }
    }
  }, [tasks]);

  function handleAdd(values: TaskFormValues) {
    updateTasks((current) => addTask(current, values, crypto.randomUUID()));
    setMessage(`Added "${values.title}" to ${columnLabel(values.column)}.`);
  }

  function handleMove(task: Task, direction: -1 | 1) {
    const index = COLUMNS.findIndex((c) => c.id === task.column);
    const target = COLUMNS[index + direction];
    if (!target) return;
    updateTasks((current) => moveTask(current, task.id, direction));
    setMessage(`Moved "${task.title}" to ${target.label}.`);
    // The card remounts in its new column; keep focus on the same control.
    const card = `[data-task-id="${task.id}"]`;
    pendingFocus.current = [
      `${card} [data-move="${direction}"]`,
      `${card} [data-move="${-direction}"]`,
    ];
  }

  function handleDelete(task: Task) {
    updateTasks((current) => removeTask(current, task.id));
    setMessage(`Deleted "${task.title}".`);
    pendingFocus.current = [`#column-${task.column}-heading`];
  }

  return (
    <div className="flex flex-col gap-8">
      <AddTaskForm onAdd={handleAdd} />

      <div role="status" aria-live="polite" className="sr-only">
        {message}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {COLUMNS.map((column) => {
          const columnTasks = tasks.filter((t) => t.column === column.id);
          return (
            <section
              key={column.id}
              aria-labelledby={`column-${column.id}-heading`}
              className="flex flex-col gap-3 rounded-xl bg-muted p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2
                  id={`column-${column.id}-heading`}
                  tabIndex={-1}
                  className="text-lg font-semibold outline-offset-4"
                >
                  {column.label}
                </h2>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${BADGE_CLASS[column.id]}`}
                >
                  <span className="sr-only">Tasks: </span>
                  {columnTasks.length}
                </span>
              </div>

              {columnTasks.length === 0 ? (
                <p className="text-sm text-muted-foreground">No tasks.</p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {columnTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onMove={handleMove}
                      onDelete={handleDelete}
                    />
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function TaskCard({
  task,
  onMove,
  onDelete,
}: {
  task: Task;
  onMove: (task: Task, direction: -1 | 1) => void;
  onDelete: (task: Task) => void;
}) {
  const index = COLUMNS.findIndex((c) => c.id === task.column);
  const previous = COLUMNS[index - 1];
  const next = COLUMNS[index + 1];

  return (
    <li
      data-task-id={task.id}
      className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3 text-card-foreground"
    >
      <h3 className="text-base font-medium break-words">{task.title}</h3>
      {task.notes && (
        <p className="text-sm break-words text-muted-foreground">{task.notes}</p>
      )}
      <div className="flex items-center gap-1">
        {previous && (
          <Button
            variant="outline"
            size="icon"
            data-move="-1"
            aria-label={`Move "${task.title}" to ${previous.label}`}
            onClick={() => onMove(task, -1)}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
        )}
        {next && (
          <Button
            variant="outline"
            size="icon"
            data-move="1"
            aria-label={`Move "${task.title}" to ${next.label}`}
            onClick={() => onMove(task, 1)}
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        )}
        <Button
          variant="destructive"
          size="icon"
          className="ml-auto"
          aria-label={`Delete "${task.title}"`}
          onClick={() => onDelete(task)}
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}
