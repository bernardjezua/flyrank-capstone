import { ArrowRight, LoaderCircle, Pencil, Plus, Trash2, type LucideIcon } from "lucide-react";

import { ToolErrorCard } from "@/components/chat/sprint-health-card";
import { StatusDot } from "@/components/status";
import type { TaskToolPart } from "@/lib/chat-tools";
import { STATUS_LABEL } from "@/lib/sprint-data";
import type { TaskChange } from "@/lib/task-tools";
import { cn } from "@/lib/utils";

const ICON: Record<TaskChange["action"], LucideIcon> = {
  added: Plus,
  renamed: Pencil,
  moved: ArrowRight,
  deleted: Trash2,
};
const VERB: Record<TaskChange["action"], string> = {
  added: "Added",
  renamed: "Renamed",
  moved: "Moved",
  deleted: "Deleted",
};

const shell = "w-full max-w-md rounded-xl border bg-card shadow-sm";
const fade = "motion-safe:animate-in motion-safe:fade-in-0 duration-200";

/** One board change the assistant made (or tried to): working, done, or why it could not. */
export function TaskChangeCard({ part }: { part: TaskToolPart }) {
  switch (part.state) {
    case "output-available": {
      const change = part.output;
      const Icon = ICON[change.action];
      return (
        <div className={cn(shell, "border-border", fade)} role="group" aria-label="Board change">
          <div className="flex items-start gap-3 p-3">
            <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
            <div className="min-w-0 text-sm">
              <p className="font-semibold break-words">
                {VERB[change.action]} “{change.title}”
              </p>
              <p className="flex flex-wrap items-center gap-x-2 text-muted-foreground">
                {change.previousTitle && <span className="break-words">was “{change.previousTitle}”</span>}
                {change.column && (
                  <span className="inline-flex items-center gap-1.5">
                    <StatusDot status={change.column} />
                    {STATUS_LABEL[change.column]}
                  </span>
                )}
                <span className="break-words">{change.sprint}</span>
              </p>
            </div>
          </div>
        </div>
      );
    }

    case "output-error":
      return <ToolErrorCard title="Couldn't change the board" detail={part.errorText} />;

    case "input-streaming":
    case "input-available":
      return (
        <div className={cn(shell, "border-border")} role="group" aria-label="Board change">
          <div className="flex items-center gap-3 p-3">
            <LoaderCircle aria-hidden="true" className="size-4 shrink-0 text-primary motion-safe:animate-spin" />
            <p className="text-sm font-semibold">Updating your board</p>
          </div>
        </div>
      );

    default:
      return null;
  }
}
