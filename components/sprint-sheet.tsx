import { cn } from "@/lib/utils";

/**
 * A static preview of what a sprint looks like in Sprintwise: one week of
 * ticks and a ruled list of tasks. It is example content, labelled as such.
 * It uses the same status tokens the board will use.
 */

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;
const TODAY = 2; // Wednesday

const STATUS = {
  done: { label: "Done", dot: "bg-status-done" },
  review: { label: "In review", dot: "bg-status-review" },
  progress: { label: "In progress", dot: "bg-status-progress" },
  todo: { label: "To do", dot: "bg-status-todo" },
} as const;

const TASKS: { title: string; status: keyof typeof STATUS }[] = [
  { title: "Draft onboarding copy", status: "done" },
  { title: "Wire up the chat route", status: "done" },
  { title: "Review board column spacing", status: "review" },
  { title: "Write the sprint goal", status: "progress" },
  { title: "Plan the retro", status: "todo" },
];

export function SprintSheet({ className }: { className?: string }) {
  const done = TASKS.filter((t) => t.status === "done").length;

  return (
    <figure
      className={cn(
        "min-w-0 rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-sm",
        className,
      )}
    >
      <figcaption className="flex items-baseline justify-between gap-4">
        <span className="font-heading text-2xl font-medium">Sprint 48</span>
        <span className="text-sm text-muted-foreground tabular-nums">
          30 Nov to 4 Dec
        </span>
      </figcaption>

      <ol
        aria-label="Days of the sprint"
        className="mt-6 grid grid-cols-5 gap-2 border-b border-hairline pb-4"
      >
        {DAYS.map((day, i) => (
          <li
            key={day}
            aria-current={i === TODAY ? "date" : undefined}
            className="flex flex-col items-center gap-2"
          >
            <span
              aria-hidden
              className={cn(
                "w-0.5 rounded-full",
                i === TODAY
                  ? "h-6 bg-primary"
                  : i < TODAY
                    ? "h-4 bg-muted-foreground"
                    : "h-4 bg-hairline",
              )}
            />
            <span
              className={cn(
                "text-xs",
                i === TODAY
                  ? "font-medium text-foreground"
                  : "text-muted-foreground",
              )}
            >
              {day}
            </span>
          </li>
        ))}
      </ol>

      <ul>
        {TASKS.map(({ title, status }) => (
          <li
            key={title}
            className="flex items-center gap-3 border-b border-hairline py-3 last:border-b-0"
          >
            <span
              aria-hidden
              className={cn("size-2 shrink-0 rounded-full", STATUS[status].dot)}
            />
            <span className="min-w-0 flex-1 truncate">{title}</span>
            <span className="shrink-0 text-sm text-muted-foreground">
              {STATUS[status].label}
            </span>
          </li>
        ))}
      </ul>

      <p className="mt-4 text-sm text-muted-foreground tabular-nums">
        {done} of {TASKS.length} done
      </p>
      <p className="sr-only">Example sprint, not your data</p>
    </figure>
  );
}
