import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

// Every text control shares one height, radius and border. The border itself is
// the only line: hover darkens it and focus recolors it (see globals.css), so
// there is never a second ring beside it. Text is small on phones, larger from sm up.
const control =
  "w-full rounded-lg border border-input bg-card px-3 text-sm text-card-foreground transition-colors placeholder:text-sm placeholder:text-muted-foreground hover:border-foreground/50 aria-invalid:border-destructive disabled:opacity-50 sm:text-[0.9375rem] sm:placeholder:text-[0.9375rem]";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea className={cn(control, "py-2", className)} {...props} />
  );
}
