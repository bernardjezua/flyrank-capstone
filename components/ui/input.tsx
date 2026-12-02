import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

// Every text control shares one height, radius, border and placeholder color.
const control =
  "w-full rounded-lg border border-input bg-card px-3 text-[16px] text-card-foreground transition-colors placeholder:text-muted-foreground aria-invalid:border-destructive disabled:opacity-50";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea className={cn(control, "py-2", className)} {...props} />
  );
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <select className={cn(control, "h-10 pr-8", className)} {...props}>
      {children}
    </select>
  );
}
