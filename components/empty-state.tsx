import type { ReactNode } from "react";

import { LogoMark } from "@/components/wordmark";

export function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border bg-card px-6 py-14 text-center">
      <LogoMark className="size-12" />
      <div className="flex max-w-md flex-col gap-1">
        <h2 className="text-2xl">{title}</h2>
        <p className="text-muted-foreground">{text}</p>
      </div>
      {action}
    </div>
  );
}

/** Shown for the single frame before browser data is available. */
export function Loading({ label }: { label: string }) {
  return (
    <p role="status" className="py-10 text-muted-foreground">
      {label}
    </p>
  );
}
