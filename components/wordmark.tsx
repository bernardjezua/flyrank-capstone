import { cn } from "@/lib/utils";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg
        aria-hidden
        viewBox="0 0 32 32"
        width="28"
        height="28"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" className="fill-primary" />
        <path
          d="M9 21l5-5-5-5M17 21l5-5-5-5"
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-primary-foreground"
        />
      </svg>
      <span className="text-lg font-bold tracking-tight">Sprintwise</span>
    </span>
  );
}
