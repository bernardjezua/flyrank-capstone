import { cn } from "@/lib/utils";

type MarkVariant = "color" | "onDark" | "tile";

/**
 * The mark is an S drawn as a running-track lane: straight runs joined by
 * half-circle turns. The sky-blue dot is the finish line.
 *  - color: navy S, for light backgrounds
 *  - onDark: white S, for navy bands
 *  - tile: white S on a navy rounded tile, for avatars and icons
 */
export function LogoMark({
  className,
  variant = "color",
}: {
  className?: string;
  variant?: MarkVariant;
}) {
  const tile = variant === "tile";
  return (
    <svg aria-hidden viewBox="0 0 256 256" className={cn("shrink-0", className)}>
      {tile && <rect width="256" height="256" rx="56" className="fill-primary" />}
      <path
        d="M186 64H96A32 32 0 0 0 96 128H160A32 32 0 0 1 160 192H86"
        fill="none"
        strokeWidth={tile ? 30 : 32}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={
          variant === "color" ? "stroke-primary" : "stroke-primary-foreground"
        }
      />
      <circle cx="70" cy="192" r={tile ? 17 : 16} className="fill-highlight" />
    </svg>
  );
}

export function Wordmark({
  className,
  onDark = false,
}: {
  className?: string;
  /** Use on navy backgrounds: the S and the name turn white. */
  onDark?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className="size-8" variant={onDark ? "onDark" : "color"} />
      <span className="font-heading text-xl font-semibold">Sprintwise</span>
    </span>
  );
}
