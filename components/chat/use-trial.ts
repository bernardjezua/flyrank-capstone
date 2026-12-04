"use client";

import { useEffect, useState } from "react";

import type { TrialStatus } from "@/lib/trial";

/**
 * How many free messages the visitor has left, read from the server (which does
 * the real counting). Refreshed on load and after every reply. Null until known,
 * or if it cannot be read: the chat route is the gate either way.
 */
export function useTrial(busy: boolean): TrialStatus | null {
  const [status, setStatus] = useState<TrialStatus | null>(null);

  useEffect(() => {
    if (busy) return;
    const controller = new AbortController();
    fetch("/api/trial", { signal: controller.signal, cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<TrialStatus>) : null))
      .then((next) => {
        if (next) setStatus(next);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [busy]);

  return status;
}
