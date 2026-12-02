"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Container } from "@/components/container";
import { EmptyState, Loading } from "@/components/empty-state";
import { PhaseBadge } from "@/components/sprints/phase-badge";
import { ProgressBar } from "@/components/progress-bar";
import { buttonVariants } from "@/components/ui/button";
import { formatRange, phaseOf, toIso, type SprintPhase } from "@/lib/dates";
import { sprintProgress, useSprintwise } from "@/lib/sprintwise";

const ORDER: Record<SprintPhase, number> = { active: 0, upcoming: 1, finished: 2 };

export function SprintList() {
  const data = useSprintwise();
  if (!data) {
    return (
      <Container>
        <Loading label="Loading your sprints…" />
      </Container>
    );
  }
  if (data.sprints.length === 0) {
    return (
      <Container className="py-10">
        <EmptyState
          title="No sprints yet"
          text="A sprint is a short stretch of work with one goal. Plan your first one."
          action={
            <Link href="/sprints/new" className={buttonVariants({ size: "lg" })}>
              Plan a sprint
            </Link>
          }
        />
      </Container>
    );
  }

  const today = toIso(new Date());
  const sprints = data.sprints
    .map((s) => ({ sprint: s, phase: phaseOf(s.start, s.days, today) }))
    .sort(
      (a, b) =>
        ORDER[a.phase] - ORDER[b.phase] || b.sprint.start.localeCompare(a.sprint.start),
    );

  return (
    <Container className="py-8">
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {sprints.map(({ sprint, phase }) => {
          const progress = sprintProgress(data.tasks, sprint.id);
          return (
            <li key={sprint.id} className="flex">
              <Link
                href={`/sprints/${sprint.id}`}
                className="group flex w-full flex-col gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:bg-accent"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-xl">{sprint.name}</h2>
                  <PhaseBadge phase={phase} />
                </div>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {formatRange(sprint.start, sprint.days)} · {sprint.days} days
                </p>
                <p className="line-clamp-2 min-h-12 text-muted-foreground">
                  {sprint.goal || "No goal set"}
                </p>
                <div className="mt-auto flex flex-col gap-2">
                  <ProgressBar value={progress.percent} label={`${sprint.name} progress`} />
                  <div className="flex items-center justify-between text-sm font-medium tabular-nums">
                    <span>
                      {progress.done} of {progress.total} done
                    </span>
                    <ArrowRight
                      aria-hidden
                      className="size-4 transition-transform group-hover:translate-x-0.5"
                    />
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </Container>
  );
}
