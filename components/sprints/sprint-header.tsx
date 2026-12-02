"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { ProgressBar } from "@/components/progress-bar";
import { PhaseBadge } from "@/components/sprints/phase-badge";
import { formatRange, phaseOf, toIso } from "@/lib/dates";
import { actions, sprintProgress, type Sprint, type State } from "@/lib/sprintwise";
import { cn } from "@/lib/utils";

const TAB =
  "inline-flex h-8 items-center rounded-full px-3.5 text-sm font-semibold transition-colors";

/**
 * The top of a sprint's working area. The board and the sprint details share it
 * exactly: same name, dates and progress, and the same two tabs to move between
 * the two views of the same sprint. Anything passed as children (the board's
 * add-task form) sits underneath.
 */
export function SprintHeader({
  data,
  sprint,
  current,
  children,
}: {
  data: State;
  sprint: Sprint;
  current: "board" | "details";
  children?: ReactNode;
}) {
  const progress = sprintProgress(data.tasks, sprint.id);
  const phase = phaseOf(sprint.start, sprint.days, toIso(new Date()));

  return (
    <div className="flex flex-col gap-3 border-b border-hairline bg-card px-4 py-3 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-xl">{sprint.name}</h2>
            <PhaseBadge phase={phase} />
          </div>
          <p className="text-sm text-muted-foreground">
            <span className="tabular-nums">{formatRange(sprint.start, sprint.days)}</span>
            {sprint.goal && <> · {sprint.goal}</>}
          </p>
        </div>

        <div className="flex w-full items-center justify-between gap-4 sm:w-auto sm:justify-end">
          <div className="flex min-w-36 flex-1 flex-col gap-1.5 sm:w-52 sm:flex-none">
            <ProgressBar value={progress.percent} label="Sprint progress" />
            <p className="text-sm font-medium tabular-nums">
              {progress.done} of {progress.total} done
            </p>
          </div>
          <nav
            aria-label="Sprint views"
            className="inline-flex shrink-0 rounded-full border border-border bg-muted p-0.5"
          >
            <Link
              href="/board"
              onClick={() => actions.setActiveSprint(sprint.id)}
              aria-current={current === "board" ? "page" : undefined}
              className={cn(
                TAB,
                current === "board"
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-accent",
              )}
            >
              Board
            </Link>
            <Link
              href={`/sprints/${sprint.id}`}
              aria-current={current === "details" ? "page" : undefined}
              className={cn(
                TAB,
                current === "details"
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-accent",
              )}
            >
              Details
            </Link>
          </nav>
        </div>
      </div>
      {children}
    </div>
  );
}
