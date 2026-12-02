import { cn } from "@/lib/utils";

/**
 * The mark is five ticks, Monday to Friday, with the middle one raised in the
 * accent: a sprint week at a glance. The same motif returns in the sprint sheet.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg
        aria-hidden
        viewBox="0 0 32 24"
        width="28"
        height="21"
        className="shrink-0"
      >
        <rect x="4" y="5" width="3" height="16" rx="1.5" className="fill-muted-foreground" />
        <rect x="10" y="5" width="3" height="16" rx="1.5" className="fill-muted-foreground" />
        <rect x="16" y="1" width="3" height="20" rx="1.5" className="fill-primary" />
        <rect x="22" y="5" width="3" height="16" rx="1.5" className="fill-muted-foreground" />
        <rect x="28" y="5" width="3" height="16" rx="1.5" className="fill-muted-foreground" />
      </svg>
      <span className="font-heading text-xl font-medium">Sprintwise</span>
    </span>
  );
}
