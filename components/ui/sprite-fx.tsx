"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { cn } from "cn";

/**
 * Pixel sprite sheets rendered with pixelfx (https://github.com/patch-gg/pixelfx, MIT) in the
 * brand palette. Each sheet is a transparent PNG grid in `public/sprites/`; the numbers below
 * come from the `meta.pixelfx` block of the JSON that pixelfx writes next to it.
 */
export const SPRITES = {
  slime: { src: "/sprites/slime.png", frames: 27, fps: 15, columns: 5, width: 112, height: 88 },
} as const;

export type SpriteName = keyof typeof SPRITES;

const QUERY = "(prefers-reduced-motion: reduce)";
function subscribeMotion(onChange: () => void) {
  const mq = window.matchMedia?.(QUERY);
  mq?.addEventListener("change", onChange);
  return () => mq?.removeEventListener("change", onChange);
}
const reducedNow = () => window.matchMedia?.(QUERY).matches ?? false;

/** True when the visitor asked the OS for less motion. Server render assumes motion is fine. */
export function usePrefersReducedMotion() {
  return useSyncExternalStore(subscribeMotion, reducedNow, () => false);
}

type SpriteFxProps = {
  name: SpriteName;
  /** Integer scale, so pixels stay crisp. */
  scale?: number;
  className?: string;
  /** Frame to hold when motion is reduced (and before the first tick). */
  stillFrame?: number;
};

/**
 * Loops a pixelfx sheet by stepping `background-position`: no canvas, no runtime library. It is
 * decorative (`aria-hidden`) and holds one still frame when motion is reduced.
 */
export function SpriteFx({ name, scale = 1, className, stillFrame = 0 }: SpriteFxProps) {
  const sheet = SPRITES[name];
  const reduced = usePrefersReducedMotion();
  const [frame, setFrame] = useState(stillFrame);

  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    let raf = 0;
    let last = -1;
    const tick = (now: number) => {
      const next = Math.floor(((now - start) / 1000) * sheet.fps) % sheet.frames;
      if (next !== last) {
        last = next;
        setFrame(next);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced, sheet]);

  const shown = reduced ? stillFrame : frame;
  const col = shown % sheet.columns;
  const row = Math.floor(shown / sheet.columns);
  return (
    <span
      aria-hidden="true"
      className={cn("pointer-events-none inline-block shrink-0", className)}
      style={{
        width: sheet.width * scale,
        height: sheet.height * scale,
        backgroundImage: `url(${sheet.src})`,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${sheet.columns * sheet.width * scale}px ${Math.ceil(sheet.frames / sheet.columns) * sheet.height * scale}px`,
        backgroundPosition: `-${col * sheet.width * scale}px -${row * sheet.height * scale}px`,
        imageRendering: "pixelated",
      }}
    />
  );
}
