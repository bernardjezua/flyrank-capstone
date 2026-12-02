"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { ProgressBar } from "@/components/progress-bar";
import { PhaseBadge } from "@/components/sprints/phase-badge";
import { buttonVariants } from "@/components/ui/button";
import { formatRange, phaseOf, toIso } from "@/lib/dates";
import { sprintProgress, type State } from "@/lib/sprintwise";
import { cn } from "@/lib/utils";

/**
 * The sprint list used by both the board and the sprints screens. Items are
 * links when `hrefFor` is given, otherwise buttons that call `onSelect`.
 */
export function SprintSidebar({
  data,
  selectedId,
  hrefFor,
  onSelect,
  onNavigate,
  footer,
}: {
  data: State;
  selectedId: string | null;
  hrefFor?: (id: string) => string;
  onSelect?: (id: string) => void;
  onNavigate: () => void;
  footer: ReactNode;
}) {
  const today = toIso(new Date());
  const sprints = [...data.sprints].sort((a, b) => b.start.localeCompare(a.start));

  return (
    <>
      <div className="px-4 pt-2 pb-3 lg:pt-4">
        <p className="font-heading text-base font-semibold">Sprints</p>
      </div>
      <div className="px-4 pb-3">
        <Link
          href="/sprints/new"
          onClick={onNavigate}
          className={cn(buttonVariants(), "w-full")}
        >
          <Plus aria-hidden />
          New sprint
        </Link>
      </div>
      <nav aria-label="Your sprints" className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
        {sprints.length === 0 ? (
          <p className="px-3 py-4 text-muted-foreground">No sprints yet</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {sprints.map((sprint) => {
              const isActive = sprint.id === selectedId;
              const progress = sprintProgress(data.tasks, sprint.id);
              const body = (
                <>
                  <span className="flex items-start justify-between gap-2">
                    <span className={cn("truncate text-sm", isActive && "font-semibold")}>
                      {sprint.name}
                    </span>
                    <PhaseBadge phase={phaseOf(sprint.start, sprint.days, today)} />
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {formatRange(sprint.start, sprint.days)}
                  </span>
                  <ProgressBar
                    value={progress.percent}
                    label={`${sprint.name} progress`}
                    className="h-1.5"
                  />
                </>
              );
              const className = cn(
                "flex w-full flex-col gap-1.5 rounded-xl px-3 py-2.5 text-left transition-colors",
                isActive ? "bg-accent" : "hover:bg-accent/60",
              );
              return (
                <li key={sprint.id}>
                  {hrefFor ? (
                    <Link
                      href={hrefFor(sprint.id)}
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => {
                        onSelect?.(sprint.id);
                        onNavigate();
                      }}
                      className={className}
                    >
                      {body}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      aria-current={isActive ? "true" : undefined}
                      onClick={() => {
                        onSelect?.(sprint.id);
                        onNavigate();
                      }}
                      className={className}
                    >
                      {body}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </nav>
      <div className="border-t border-hairline px-4 py-3 text-sm">{footer}</div>
    </>
  );
}
