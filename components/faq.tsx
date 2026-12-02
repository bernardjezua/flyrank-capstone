import { Plus } from "lucide-react";

import { faq } from "@/lib/landing";

/**
 * Native <details> gives keyboard and screen reader behaviour for free. The
 * open and close animation is CSS only (see .faq in globals.css).
 */
export function Faq() {
  return (
    <div className="flex flex-col gap-3">
      {faq.map(({ q, a }) => (
        <details
          key={q}
          className="faq group rounded-2xl border border-border bg-card transition-shadow open:shadow-md"
        >
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-3 text-lg font-semibold marker:hidden [&::-webkit-details-marker]:hidden">
            <span className="font-heading">{q}</span>
            <span
              aria-hidden
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground transition-[transform,background-color] duration-300 group-open:rotate-45 group-open:bg-highlight group-open:text-highlight-foreground"
            >
              <Plus className="size-4" />
            </span>
          </summary>
          <p className="px-5 pb-5 text-lg text-muted-foreground">{a}</p>
        </details>
      ))}
    </div>
  );
}
