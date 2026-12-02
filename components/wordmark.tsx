import { cn } from "@/lib/utils";

type MarkVariant = "color" | "onDark" | "tile";

/**
 * The mark is a goal flag: a swallowtail pennant on a pole, leaning forward
 * for momentum, with a sky-blue finial. A sprint is a short run toward a goal,
 * and the flag is that goal.
 *  - color: navy flag, for light backgrounds
 *  - onDark: white flag, for navy bands
 *  - tile: white flag on a navy rounded tile, for avatars and icons
 */
export function LogoMark({
  className,
  variant = "color",
}: {
  className?: string;
  variant?: MarkVariant;
}) {
  const tile = variant === "tile";
  const ink = variant === "color" ? "stroke-primary fill-primary" : "stroke-primary-foreground fill-primary-foreground";
  return (
    <svg aria-hidden viewBox="0 0 256 256" className={cn("shrink-0", className)}>
      {tile && <rect width="256" height="256" rx="56" className="fill-primary" />}
      <g transform={tile ? "translate(31 31) scale(0.76)" : undefined}>
        <g transform="translate(18 0) skewX(-7)">
          <line
            x1="76"
            y1="40"
            x2="76"
            y2="216"
            strokeWidth="20"
            strokeLinecap="round"
            className={ink}
          />
          <path
            d="M96 54H206L178 100L206 146H96Z"
            strokeWidth="16"
            strokeLinejoin="round"
            className={ink}
          />
          <circle cx="76" cy="40" r="16" className="fill-highlight stroke-none" />
        </g>
      </g>
    </svg>
  );
}

export function Wordmark({
  className,
  onDark = false,
}: {
  className?: string;
  /** Use on navy backgrounds: the flag and the name turn white. */
  onDark?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className="size-8" variant={onDark ? "onDark" : "color"} />
      <span className="font-heading text-xl font-semibold">Sprintwise</span>
    </span>
  );
}
