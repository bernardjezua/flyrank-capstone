"use client";

import { Pause, Play } from "lucide-react";
import { useState } from "react";

import { stack } from "@/lib/landing";

function Logos() {
  return (
    <>
      {stack.map(({ icon, name }) => (
        <li
          key={name}
          className="flex shrink-0 items-center gap-3 rounded-full border border-hairline bg-card px-5 py-3 shadow-sm"
        >
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="size-6"
            style={{ fill: `#${icon.hex}` }}
          >
            <path d={icon.path} />
          </svg>
          <span className="font-heading text-lg font-semibold whitespace-nowrap">{name}</span>
        </li>
      ))}
    </>
  );
}

/**
 * One endless row of the tools behind Sprintwise, sliding right to left.
 * The track is the list twice so it loops without a jump; the second copy is
 * hidden from assistive tech. It pauses on hover, and a button lets anyone
 * stop it for good, because moving content must be stoppable.
 */
export function LogoMarquee() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        className="marquee relative w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
        data-paused={paused}
      >
        <div className="marquee-track flex-nowrap gap-4 py-2">
          <ul className="flex shrink-0 flex-nowrap items-center gap-4" aria-label="Tools used to build Sprintwise">
            <Logos />
          </ul>
          <ul className="flex shrink-0 flex-nowrap items-center gap-4" aria-hidden>
            <Logos />
          </ul>
        </div>
      </div>
      <button
        type="button"
        aria-pressed={paused}
        onClick={() => setPaused((p) => !p)}
        className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold transition-colors hover:bg-accent"
      >
        {paused ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}
        {paused ? "Play scrolling" : "Pause scrolling"}
      </button>
    </div>
  );
}
