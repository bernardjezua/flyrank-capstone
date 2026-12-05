"use client";

import type { VariantProps } from "class-variance-authority";
import { Check, Loader2, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { Button, type buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ButtonStatus = "idle" | "loading" | "success" | "error";

export type ButtonLabels = {
  idle: string;
  loading: string;
  success: string;
  error: string;
};

/** Words announced to screen readers when the state changes (idle says nothing). */
const ANNOUNCE: Record<ButtonStatus, (labels: ButtonLabels) => string> = {
  idle: () => "",
  loading: (l) => l.loading,
  success: (l) => l.success,
  error: (l) => l.error,
};

type Props = Omit<React.ComponentProps<typeof Button>, "children" | "aria-label"> &
  VariantProps<typeof buttonVariants> & {
    status?: ButtonStatus;
    labels: ButtonLabels;
    /** Shown beside the idle label only. */
    icon?: ReactNode;
  };

// One layer per state, stacked in a single grid cell: the button is as wide as the longest label,
// so swapping states never reflows its neighbours. Only opacity and transform animate. Layers
// that are not showing are also `invisible`, so checkers such as WAVE do not read their
// transparent text as low contrast (visibility flips after the fade out, and at once on the way in).
const layer =
  "col-start-1 row-start-1 inline-flex items-center justify-center gap-2 transition-[opacity,translate,scale,visibility] motion-reduce:translate-y-0 motion-reduce:scale-100";
const shown = "visible opacity-100 translate-y-0 scale-100 duration-[260ms] ease-out";
const hiddenAbove = "invisible pointer-events-none opacity-0 -translate-y-2 duration-150 ease-in";
const hiddenBelow = "invisible pointer-events-none opacity-0 translate-y-2 duration-150 ease-in";

/**
 * A button that has a state for every moment of an async action: idle, loading, success, error.
 * It keeps focus and its width while loading, ignores clicks until the run settles, and says what
 * happened out loud. Its accessible name stays the idle label.
 */
export function StatefulButton({
  status = "idle",
  labels,
  icon,
  disabled,
  className,
  onClick,
  type = "button",
  ...props
}: Props) {
  const loading = status === "loading";
  return (
    <>
      <Button
        {...props}
        type={type}
        // Not `disabled` while loading: that would drop keyboard focus mid-action.
        disabled={disabled}
        aria-label={labels.idle}
        aria-busy={loading || undefined}
        data-status={status}
        onClick={(event) => {
          if (loading) {
            event.preventDefault();
            return;
          }
          onClick?.(event);
        }}
        className={cn(
          "grid",
          status === "error" && "animate-[sw-shake_420ms_ease-out_1] motion-reduce:animate-none",
          status === "success" && "bg-status-done text-status-done-foreground border-transparent hover:bg-status-done",
          status === "error" && "border-destructive",
          loading && "cursor-progress",
          className,
        )}
      >
        <span aria-hidden="true" className={cn(layer, status === "idle" ? shown : hiddenAbove)}>
          {icon}
          {labels.idle}
        </span>
        <span aria-hidden="true" className={cn(layer, loading ? shown : status === "idle" ? hiddenBelow : hiddenAbove)}>
          <Loader2 className="animate-spin motion-reduce:[animation-duration:2s]" />
          {labels.loading}
        </span>
        <span
          aria-hidden="true"
          className={cn(layer, status === "success" ? shown : hiddenBelow, status === "success" && "ease-[cubic-bezier(0.34,1.56,0.64,1)]")}
        >
          <Check />
          {labels.success}
        </span>
        <span aria-hidden="true" className={cn(layer, status === "error" ? shown : hiddenBelow)}>
          <RotateCcw />
          {labels.error}
        </span>
      </Button>
      <span aria-live="polite" className="sr-only">
        {ANNOUNCE[status](labels)}
      </span>
    </>
  );
}

/**
 * Drives a StatefulButton from an async task. `run` resolves the task: returning `false` or
 * throwing is an error, anything else is a success. The button then returns to idle by itself.
 * A run that is superseded, or that finishes after unmount, is dropped.
 */
export function useRunStatus(resetAfter = 1800) {
  const [status, setStatus] = useState<ButtonStatus>("idle");
  const runId = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(
    () => () => {
      runId.current += 1;
      clearTimeout(timer.current);
    },
    [],
  );

  const reset = useCallback(() => {
    clearTimeout(timer.current);
    setStatus("idle");
  }, []);

  const run = useCallback(
    async (task: () => Promise<boolean | void>) => {
      const id = ++runId.current;
      clearTimeout(timer.current);
      setStatus("loading");
      let ok = true;
      try {
        ok = (await task()) !== false;
      } catch {
        ok = false;
      }
      if (id !== runId.current) return ok;
      setStatus(ok ? "success" : "error");
      timer.current = setTimeout(() => {
        if (id === runId.current) setStatus("idle");
      }, resetAfter);
      return ok;
    },
    [resetAfter],
  );

  return { status, run, reset };
}
