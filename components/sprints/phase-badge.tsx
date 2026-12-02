import type { SprintPhase } from "@/lib/dates";
import { cn } from "@/lib/utils";

const PHASE: Record<SprintPhase, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-highlight text-highlight-foreground" },
  upcoming: { label: "Upcoming", className: "bg-secondary text-secondary-foreground" },
  finished: { label: "Finished", className: "bg-muted text-muted-foreground" },
};

export function PhaseBadge({ phase }: { phase: SprintPhase }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        PHASE[phase].className,
      )}
    >
      {PHASE[phase].label}
    </span>
  );
}
