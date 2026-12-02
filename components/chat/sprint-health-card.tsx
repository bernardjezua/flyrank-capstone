import {
  Clock,
  Flag,
  LoaderCircle,
  TrendingDown,
  TriangleAlert,
  CircleCheck,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { StatusDot } from "@/components/status";
import type { SprintHealthPart } from "@/lib/chat-tools";
import { STATUS_LABEL, STATUSES, type Status } from "@/lib/sprint-data";
import type { SprintHealth, Verdict } from "@/lib/sprint-health";
import { cn } from "@/lib/utils";

/**
 * One tool, four looks. Each state answers a different question:
 *   input-streaming  what is it doing?        a skeleton of the card to come
 *   input-available  with what input?         a spinner and the sprint being read
 *   output-available what came back?          the real card: score, columns, open work
 *   output-error     what went wrong?         a destructive card that says what to do
 * The body is keyed by state, so a change fades in over 200ms instead of jumping.
 */

const VERDICT: Record<Verdict, { label: string; icon: LucideIcon; text: string; stroke: string }> = {
  "on-track": { label: "On track", icon: CircleCheck, text: "text-status-done", stroke: "stroke-status-done" },
  "at-risk": { label: "At risk", icon: TriangleAlert, text: "text-status-progress", stroke: "stroke-status-progress" },
  behind: { label: "Behind", icon: TrendingDown, text: "text-destructive", stroke: "stroke-destructive" },
  "not-started": { label: "Not started", icon: Clock, text: "text-status-backlog", stroke: "stroke-status-backlog" },
  finished: { label: "Finished", icon: Flag, text: "text-status-done", stroke: "stroke-status-done" },
};

// Literal class names so Tailwind can see them.
const BAR: Record<Status, string> = {
  backlog: "bg-status-backlog",
  todo: "bg-status-todo",
  progress: "bg-status-progress",
  review: "bg-status-review",
  done: "bg-status-done",
};

const fade = "motion-safe:animate-in motion-safe:fade-in-0 duration-200";
const shell = "w-full max-w-md overflow-hidden rounded-xl border bg-card shadow-sm";

function ScoreRing({ score, verdict }: { score: number | null; verdict: Verdict }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  const filled = score === null ? 0 : (Math.min(score, 100) / 100) * c;
  return (
    <div className="relative size-[4.5rem] shrink-0">
      <svg viewBox="0 0 72 72" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="36" cy="36" r={r} fill="none" strokeWidth="7" className="stroke-secondary" />
        <circle
          cx="36"
          cy="36"
          r={r}
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${c}`}
          className={cn(VERDICT[verdict].stroke, "motion-safe:transition-[stroke-dasharray] duration-500")}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center font-heading text-xl">
        {score === null ? "–" : score}
      </span>
    </div>
  );
}

function Result({ health }: { health: SprintHealth }) {
  const v = VERDICT[health.verdict];
  const Icon = v.icon;
  const { sprint } = health;
  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex items-center gap-4">
        <ScoreRing score={health.score} verdict={health.verdict} />
        <div className="min-w-0">
          <p className={cn("flex items-center gap-1.5 text-sm font-semibold", v.text)}>
            <Icon aria-hidden="true" className="size-4" />
            {v.label}
          </p>
          <h3 className="truncate text-lg">{sprint.name}</h3>
          <p className="text-sm text-muted-foreground">
            {sprint.range}
            {sprint.day ? ` · day ${sprint.day} of ${sprint.days}` : ` · ${sprint.days} days`}
          </p>
        </div>
      </div>

      <p className="text-sm">
        <strong className="font-semibold">{health.donePercent}% done</strong>
        <span className="text-muted-foreground">
          {" "}
          ({health.counts.done} of {health.total} tasks)
          {sprint.phase === "active" ? `, ${health.elapsedPercent}% of the time used` : ""}
        </span>
      </p>

      <div>
        <div
          role="img"
          aria-label={`Tasks by column: ${STATUSES.map((s) => `${health.counts[s]} ${STATUS_LABEL[s]}`).join(", ")}`}
          className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-secondary"
        >
          {STATUSES.filter((s) => health.counts[s] > 0).map((s) => (
            <span
              key={s}
              className={cn("h-full", BAR[s])}
              style={{ flexGrow: health.counts[s] }}
            />
          ))}
        </div>
        <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          {STATUSES.map((s) => (
            <li key={s} className="flex items-center gap-2">
              <StatusDot status={s} />
              <span className="text-muted-foreground">{STATUS_LABEL[s]}</span>
              <span className="ml-auto font-semibold tabular-nums">{health.counts[s]}</span>
            </li>
          ))}
        </ul>
      </div>

      {health.open.length > 0 && (
        <div>
          <p className="text-sm font-semibold">Still open</p>
          <ul className="mt-1 list-disc pl-5 text-sm text-muted-foreground">
            {health.open.map((title) => (
              <li key={title}>{title}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** The designed failure: calm, says what happened, offers the way out. */
export function ToolErrorCard({
  title,
  detail,
  onRetry,
}: {
  title: string;
  detail: string;
  onRetry?: () => void;
}) {
  return (
    <div className={cn(shell, "border-destructive")} role="alert">
      <div key="error" className={cn("flex items-start gap-3 p-4", fade)}>
        <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-destructive" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-destructive">{title}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{detail}</p>
          {onRetry && (
            <Button type="button" variant="outline" size="sm" className="mt-3" onClick={onRetry}>
              Try again
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function SprintHealthCard({
  part,
  onRetry,
}: {
  part: SprintHealthPart;
  onRetry?: () => void;
}) {
  switch (part.state) {
    case "input-streaming":
      return (
        <div className={cn(shell, "border-hairline")} role="group" aria-label="Sprint health check">
          <div key="streaming" className={cn("flex items-center gap-4 p-4", fade)}>
            <div aria-hidden="true" className="size-[4.5rem] shrink-0 rounded-full bg-secondary motion-safe:animate-pulse" />
            <div aria-hidden="true" className="flex-1 space-y-2">
              <div className="h-3 w-1/3 rounded bg-secondary motion-safe:animate-pulse" />
              <div className="h-4 w-2/3 rounded bg-secondary motion-safe:animate-pulse" />
              <div className="h-3 w-1/2 rounded bg-secondary motion-safe:animate-pulse" />
            </div>
            <span className="sr-only">Preparing a sprint health check</span>
          </div>
        </div>
      );

    case "input-available":
      return (
        <div className={cn(shell, "border-border")} role="group" aria-label="Sprint health check">
          <div key="running" className={cn("flex items-center gap-3 p-4", fade)}>
            <LoaderCircle aria-hidden="true" className="size-5 shrink-0 text-primary motion-safe:animate-spin" />
            <div className="min-w-0">
              <p className="text-sm font-semibold">Checking sprint health</p>
              <p className="truncate text-sm text-muted-foreground">
                {part.input.sprint ? `Reading “${part.input.sprint}”` : "Reading the sprint on your board"}
              </p>
            </div>
          </div>
        </div>
      );

    case "output-available":
      return (
        <div className={cn(shell, "border-border")} role="group" aria-label={`Sprint health: ${part.output.sprint.name}`}>
          <div key="done" className={fade}>
            <Result health={part.output} />
          </div>
        </div>
      );

    case "output-error":
      return <ToolErrorCard title="Couldn't check the sprint" detail={part.errorText} onRetry={onRetry} />;

    default:
      // Approval states are unused: this tool runs without asking.
      return null;
  }
}
