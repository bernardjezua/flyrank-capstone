"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { DayTicks } from "@/components/day-ticks";
import { EmptyState } from "@/components/empty-state";
import { ProgressBar } from "@/components/progress-bar";
import { PhaseBadge } from "@/components/sprints/phase-badge";
import { StatusDot } from "@/components/status";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  addDays,
  formatRange,
  phaseOf,
  todayIndex,
  toIso,
  weekdayShort,
} from "@/lib/dates";
import {
  actions,
  sprintProgress,
  STATUS_LABEL,
  STATUSES,
  useSprintwise,
} from "@/lib/sprintwise";

/** The working area for one sprint. Lives inside the sprints workspace. */
export function SprintDetail({ id }: { id: string }) {
  const data = useSprintwise();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);

  if (!data) return null;

  const sprint = data.sprints.find((s) => s.id === id);
  if (!sprint) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <EmptyState
          title="This sprint does not exist"
          text="It may have been deleted, or it lives in another browser."
          action={
            <Link href="/sprints/new" className={buttonVariants({ size: "lg" })}>
              Plan a sprint
            </Link>
          }
        />
      </div>
    );
  }

  const today = toIso(new Date());
  const phase = phaseOf(sprint.start, sprint.days, today);
  const progress = sprintProgress(data.tasks, sprint.id);
  const tasks = data.tasks.filter((t) => t.sprintId === sprint.id);
  const ticks = Array.from({ length: sprint.days }, (_, i) => {
    const day = addDays(sprint.start, i);
    return sprint.days <= 7 ? weekdayShort(day) : String(Number(day.slice(8)));
  });
  const tickToday = todayIndex(sprint.start, sprint.days, today);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto grid w-full max-w-5xl gap-6 p-4 sm:p-8 lg:grid-cols-[2fr_1fr]">
        <div className="flex flex-wrap items-start justify-between gap-4 lg:col-span-2">
          <div className="min-w-0 max-w-2xl">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-3xl sm:text-4xl">{sprint.name}</h2>
              <PhaseBadge phase={phase} />
            </div>
            <p className="mt-2 text-lg text-muted-foreground">
              {sprint.goal || "No goal set for this sprint"}
            </p>
          </div>
          <Link
            href="/board"
            onClick={() => actions.setActiveSprint(sprint.id)}
            className={buttonVariants({ size: "lg" })}
          >
            Open on the board
          </Link>
        </div>

        <section
          aria-labelledby="schedule-heading"
          className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 id="schedule-heading" className="text-xl">
              Schedule
            </h3>
            <span className="text-sm text-muted-foreground tabular-nums">
              {formatRange(sprint.start, sprint.days)} · {sprint.days} days
            </span>
          </div>
          <DayTicks labels={ticks} today={tickToday} />
          <div className="flex flex-col gap-2 border-t border-hairline pt-5">
            <ProgressBar value={progress.percent} label="Sprint progress" />
            <p className="text-sm font-medium tabular-nums">
              {progress.done} of {progress.total} tasks done
            </p>
          </div>
        </section>

        <section
          aria-labelledby="counts-heading"
          className="rounded-2xl border border-border bg-card p-5 sm:p-6"
        >
          <h3 id="counts-heading" className="text-xl">
            By column
          </h3>
          <dl className="mt-4 flex flex-col">
            {STATUSES.map((status) => (
              <div
                key={status}
                className="flex items-center gap-3 border-b border-hairline py-2.5 last:border-b-0"
              >
                <StatusDot status={status} />
                <dt className="flex-1">{STATUS_LABEL[status]}</dt>
                <dd className="font-semibold tabular-nums">
                  {tasks.filter((t) => t.status === status).length}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section
          aria-labelledby="tasks-heading"
          className="rounded-2xl border border-border bg-card p-5 sm:p-6 lg:col-span-2"
        >
          <h3 id="tasks-heading" className="text-xl">
            Tasks
          </h3>
          {tasks.length === 0 ? (
            <p className="mt-3 text-muted-foreground">
              No tasks yet. Add some on the board.
            </p>
          ) : (
            <ul className="mt-4 flex flex-col">
              {tasks.map((task) => (
                <li
                  key={task.id}
                  className="flex items-center gap-3 border-b border-hairline py-3 last:border-b-0"
                >
                  <StatusDot status={task.status} />
                  <span className="min-w-0 flex-1 break-words">{task.title}</span>
                  <span className="shrink-0 text-sm text-muted-foreground">
                    {STATUS_LABEL[task.status]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="danger-heading"
          className="flex flex-col gap-3 rounded-2xl border border-hairline bg-card p-5 sm:p-6 lg:col-span-2"
        >
          <h3 id="danger-heading" className="text-xl">
            Delete sprint
          </h3>
          {confirming ? (
            <div className="flex flex-col gap-3">
              <p role="alert">
                Delete “{sprint.name}” and its {tasks.length} tasks? This cannot
                be undone.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => {
                    actions.deleteSprint(sprint.id);
                    router.push("/sprints");
                  }}
                >
                  <Trash2 aria-hidden />
                  Yes, delete it
                </Button>
                <Button type="button" variant="outline" onClick={() => setConfirming(false)}>
                  Keep it
                </Button>
              </div>
            </div>
          ) : (
            <div>
              <Button type="button" variant="destructive" onClick={() => setConfirming(true)}>
                <Trash2 aria-hidden />
                Delete this sprint
              </Button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
