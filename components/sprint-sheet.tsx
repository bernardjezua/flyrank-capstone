import { DayTicks } from "@/components/day-ticks";
import { StatusDot } from "@/components/status";
import { STATUS_LABEL, type Status } from "@/lib/sprint-data";
import { cn } from "@/lib/utils";

/**
 * A static preview of a sprint, drawn with the same pieces the real screens
 * use. It is example content and says so.
 */

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const TODAY = 2; // Wednesday

const TASKS: { title: string; status: Status }[] = [
  { title: "Draft onboarding copy", status: "done" },
  { title: "Wire up the chat route", status: "done" },
  { title: "Review board column spacing", status: "review" },
  { title: "Write the sprint goal", status: "progress" },
  { title: "Plan the retro", status: "todo" },
];

export function SprintSheet({
  className,
  rows = TASKS.length,
}: {
  className?: string;
  /** How many task rows to show. */
  rows?: number;
}) {
  const done = TASKS.filter((t) => t.status === "done").length;

  return (
    <figure
      className={cn(
        "min-w-0 rounded-2xl border border-hairline bg-card p-5 text-card-foreground shadow-xl sm:p-6",
        className,
      )}
    >
      <figcaption className="flex items-baseline justify-between gap-4">
        <span className="font-heading text-xl font-semibold">Sprint 48</span>
        <span className="text-sm text-muted-foreground tabular-nums">
          30 Nov to 4 Dec
        </span>
      </figcaption>

      <DayTicks
        labels={DAYS}
        today={TODAY}
        className="mt-5 border-b border-hairline pb-4"
      />

      <ul>
        {TASKS.slice(0, rows).map(({ title, status }) => (
          <li
            key={title}
            className="flex items-center gap-3 border-b border-hairline py-3 last:border-b-0"
          >
            <StatusDot status={status} />
            <span className="min-w-0 flex-1 truncate">{title}</span>
            <span className="hidden shrink-0 text-sm text-muted-foreground sm:block">
              {STATUS_LABEL[status]}
            </span>
          </li>
        ))}
      </ul>

      <p className="mt-3 text-sm font-medium tabular-nums">
        {done} of {TASKS.length} done
      </p>
      <p className="sr-only">Example sprint, not your data</p>
    </figure>
  );
}
