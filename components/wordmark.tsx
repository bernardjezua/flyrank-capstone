import { cn } from "@/lib/utils";

/**
 * The mark is two forward chevrons (>>): a sprint is a short run, and each chevron is a step
 * toward the goal. White on the brand purple tile, so it reads the same on light backgrounds,
 * navy bands, avatars and the favicon. The chevrons sit a unit right of the geometric centre
 * because a ">" carries its weight on the left. Keep it in step with `app/icon.svg`.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 32 32" className={cn("shrink-0", className)}>
      <rect width="32" height="32" rx="8" className="fill-mark" />
      <path
        d="M10 21l5-5-5-5M18 21l5-5-5-5"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-mark-foreground"
      />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className="size-8" />
      <span className="font-heading text-xl font-semibold">Sprintwise</span>
    </span>
  );
}
