"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { EmptyState } from "@/components/empty-state";
import { ProgressBar } from "@/components/progress-bar";
import { SprintSidebar } from "@/components/sprints/sprint-sidebar";
import { COLUMN_TOP, StatusDot } from "@/components/status";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { formatRange } from "@/lib/dates";
import {
  actions,
  nextStatus,
  sprintProgress,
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

/** The board: your sprints on the left, five columns filling the rest. */
export function Board() {
  const data = useSprintwise();
  if (!data) {
    return (
      <p role="status" className="mx-auto max-w-3xl px-4 py-10 text-muted-foreground">
        Loading your board…
      </p>
    );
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
  const progress = sprintProgress(data.tasks, sprint.id);
  const [announcement, setAnnouncement] = useState("");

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

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-4 border-b border-hairline bg-card px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            <h2 className="truncate text-2xl sm:text-3xl">{sprint.name}</h2>
            <p className="text-sm text-muted-foreground">
              <span className="tabular-nums">{formatRange(sprint.start, sprint.days)}</span>
              {sprint.goal && <> · {sprint.goal}</>}
            </p>
          </div>
          <div className="flex w-full items-center gap-4 sm:w-auto">
            <div className="flex min-w-40 flex-1 flex-col gap-1.5 sm:w-56 sm:flex-none">
              <ProgressBar value={progress.percent} label="Sprint progress" />
              <p className="text-sm font-medium tabular-nums">
                {progress.done} of {progress.total} done
              </p>
            </div>
            <Link
              href={`/sprints/${sprint.id}`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Details
            </Link>
          </div>
        </div>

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
          <Field label="Column">
            {(control) => (
              <Select {...control} {...form.register("status")}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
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
      </div>

      <div
        role="region"
        aria-label="Board columns"
        tabIndex={0}
        className="relative flex min-h-0 flex-1 snap-x snap-mandatory gap-3 overflow-x-auto p-4 sm:px-6 lg:grid lg:grid-cols-5 lg:overflow-x-visible"
      >
        {STATUSES.map((status) => {
          const inColumn = tasks.filter((t) => t.status === status);
          const headingId = `col-${status}`;
          return (
            <section
              key={status}
              aria-labelledby={headingId}
              className={cn(
                "flex min-h-0 w-72 shrink-0 snap-start flex-col gap-3 rounded-2xl border-t-4 bg-muted p-3 lg:w-auto",
                COLUMN_TOP[status],
              )}
            >
              <h3 className="flex items-center gap-2 px-1 text-base">
                <StatusDot status={status} />
                <span id={headingId}>{STATUS_LABEL[status]}</span>
                <span className="ml-auto text-sm font-medium text-muted-foreground tabular-nums">
                  {inColumn.length}
                  <span className="sr-only"> tasks</span>
                </span>
              </h3>
              {inColumn.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">
                  Nothing here
                </p>
              ) : (
                <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
                  {inColumn.map((task) => (
                    <TaskCard key={task.id} task={task} onMove={move} onDelete={remove} />
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}

function TaskCard({
  task,
  onMove,
  onDelete,
}: {
  task: Task;
  onMove: (task: Task, status: Status) => void;
  onDelete: (task: Task) => void;
}) {
  const prev = nextStatus(task.status, -1);
  const next = nextStatus(task.status, 1);
  return (
    <li className="flex flex-col gap-3 rounded-xl border border-hairline bg-card p-3 shadow-sm">
      <p className="break-words">{task.title}</p>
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
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="ml-auto"
          onClick={() => onDelete(task)}
          aria-label={`Delete “${task.title}”`}
        >
          <Trash2 aria-hidden />
        </Button>
      </div>
    </li>
  );
}
