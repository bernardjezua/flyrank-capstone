"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Container } from "@/components/container";
import { DayTicks } from "@/components/day-ticks";
import { EmptyState, Loading } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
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

export function SprintDetail({ id }: { id: string }) {
  const data = useSprintwise();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);

  if (!data) {
    return (
      <Container>
        <Loading label="Loading sprint…" />
      </Container>
    );
  }

  const sprint = data.sprints.find((s) => s.id === id);
  if (!sprint) {
    return (
      <>
        <PageHeader title="Sprint not found" />
        <Container className="py-8">
          <EmptyState
            title="This sprint does not exist"
            text="It may have been deleted, or it lives in another browser."
            action={
              <Link href="/sprints" className={buttonVariants({ size: "lg" })}>
                Back to sprints
              </Link>
            }
          />
        </Container>
      </>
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
    <>
      <PageHeader
        title={sprint.name}
        description={sprint.goal || "No goal set for this sprint"}
        actions={
          <Link
            href="/board"
            onClick={() => actions.setActiveSprint(sprint.id)}
            className={buttonVariants({ size: "lg" })}
          >
            Open on the board
          </Link>
        }
      />
      <Container className="grid gap-6 py-8 lg:grid-cols-[2fr_1fr]">
        <section
          aria-labelledby="schedule-heading"
          className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="schedule-heading" className="text-xl">
              Schedule
            </h2>
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground tabular-nums">
                {formatRange(sprint.start, sprint.days)} · {sprint.days} days
              </span>
              <PhaseBadge phase={phase} />
            </div>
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
          <h2 id="counts-heading" className="text-xl">
            By column
          </h2>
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
          <h2 id="tasks-heading" className="text-xl">
            Tasks
          </h2>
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
          <h2 id="danger-heading" className="text-xl">
            Delete sprint
          </h2>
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
      </Container>
    </>
  );
}
