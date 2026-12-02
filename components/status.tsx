import { STATUS_LABEL, type Status } from "@/lib/sprint-data";
import { cn } from "@/lib/utils";

const DOT: Record<Status, string> = {
  backlog: "bg-status-backlog",
  todo: "bg-status-todo",
  progress: "bg-status-progress",
  review: "bg-status-review",
  done: "bg-status-done",
};

// Literal class names so Tailwind can see them. Used by the board and its preview.
export const COLUMN_TOP: Record<Status, string> = {
  backlog: "border-status-backlog",
  todo: "border-status-todo",
  progress: "border-status-progress",
  review: "border-status-review",
  done: "border-status-done",
};

export function StatusDot({ status, className }: { status: Status; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block size-2.5 shrink-0 rounded-full", DOT[status], className)}
    />
  );
}

export function StatusLabel({ status }: { status: Status }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <StatusDot status={status} />
      {STATUS_LABEL[status]}
    </span>
  );
}
