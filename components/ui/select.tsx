"use client";

import { Select as SelectPrimitive } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

export type SelectOption = { value: string; label: string };

/**
 * A dropdown drawn by us, not the browser, so the open list uses the app's
 * font, colors and radius instead of the operating system's. Base UI supplies
 * the behavior: arrow keys, type-ahead, Escape, and screen reader roles.
 *
 * Controlled. With react-hook-form, wrap it in <Controller>.
 */
export function Select({
  id,
  name,
  value,
  onValueChange,
  options,
  className,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
}: {
  id?: string;
  name?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: readonly SelectOption[];
  className?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}) {
  return (
    <SelectPrimitive.Root
      id={id}
      name={name}
      value={value}
      items={options as SelectOption[]}
      // Base UI adds a hidden input that carries the value into a form. It is skipped by screen
      // readers, but checkers such as WAVE still look for its label, so it gets the field's label.
      inputRef={(input) => {
        const label = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`)?.textContent : null;
        if (input && label) input.setAttribute("aria-label", label);
      }}
      onValueChange={(next) => {
        if (typeof next === "string") onValueChange(next);
      }}
    >
      <SelectPrimitive.Trigger
        aria-describedby={describedBy}
        aria-invalid={invalid}
        className={cn(
          "flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-input bg-card px-3 text-left text-sm text-card-foreground transition-colors hover:border-foreground/50 aria-invalid:border-destructive data-[popup-open]:border-ring sm:text-[0.9375rem]",
          className,
        )}
      >
        <SelectPrimitive.Value />
        <SelectPrimitive.Icon>
          <ChevronDown aria-hidden className="size-4 text-muted-foreground" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner sideOffset={6} className="z-50 outline-none">
          <SelectPrimitive.Popup className="min-w-[var(--anchor-width)] rounded-xl border border-border bg-popover p-1 font-sans text-popover-foreground shadow-lg outline-none motion-safe:transition-[opacity,transform] motion-safe:duration-150 data-[starting-style]:opacity-0 data-[starting-style]:motion-safe:-translate-y-1">
            <SelectPrimitive.List>
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value}
                  className="flex min-h-9 cursor-default items-center gap-2 rounded-lg py-1.5 pr-3 pl-2 text-sm outline-none select-none data-[highlighted]:bg-accent data-[selected]:font-semibold sm:text-[0.9375rem]"
                >
                  <span className="flex size-4 shrink-0 items-center justify-center">
                    <SelectPrimitive.ItemIndicator>
                      <Check aria-hidden className="size-4" />
                    </SelectPrimitive.ItemIndicator>
                  </span>
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.List>
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
