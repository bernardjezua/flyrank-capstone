import { cn } from "@/lib/utils";

/**
 * The signature: one tick per sprint day. Past days are solid, today is tall
 * and navy, days to come are faint. Used on the sprint sheet and sprint pages.
 */
export function DayTicks({
  labels,
  today,
  label = "Days of the sprint",
  className,
}: {
  labels: string[];
  /** Zero-based index of today, or -1 when today is outside the sprint. */
  today: number;
  label?: string;
  className?: string;
}) {
  return (
    <ol
      aria-label={label}
      className={cn("grid auto-cols-fr grid-flow-col gap-1 sm:gap-2", className)}
    >
      {labels.map((text, i) => (
        <li
          key={`${text}-${i}`}
          aria-current={i === today ? "date" : undefined}
          className="flex flex-col items-center justify-end gap-2"
        >
          <span
            aria-hidden
            className={cn(
              "w-1 rounded-full",
              i === today
                ? "h-8 bg-primary"
                : today === -1 || i > today
                  ? "h-5 bg-border/60"
                  : "h-5 bg-muted-foreground",
            )}
          />
          <span
            className={cn(
              "text-xs tabular-nums",
              i === today ? "font-semibold text-foreground" : "text-muted-foreground",
            )}
          >
            {text}
          </span>
        </li>
      ))}
    </ol>
  );
}
