"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";

import { navLinks } from "@/components/site-nav";
import { buttonVariants } from "@/components/ui/button";
import { Wordmark } from "@/components/wordmark";
import { cn } from "@/lib/utils";

const MENU_ID = "mobile-menu";

/**
 * The small-screen menu: a button that opens a sidebar from the right.
 * It is a native modal <dialog>, so the browser traps focus inside it, marks
 * the rest of the page inert, closes it on Escape and returns focus to the
 * button afterwards.
 */
export function MobileNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Keep the dialog element in step with state. Only DOM calls happen here.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    } else if (!open && dialog.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [open]);

  // The page behind a modal should not scroll.
  useEffect(() => {
    if (!open) return;
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = previous;
    };
  }, [open]);

  // Escape closes the menu wherever focus happens to be.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  function onBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    // The panel fills the dialog, so a click on the dialog itself is the backdrop.
    if (event.target === event.currentTarget) setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={MENU_ID}
        aria-label="Open menu"
        onClick={() => setOpen(true)}
        className="inline-flex size-11 items-center justify-center rounded-full border border-border bg-card transition-colors hover:bg-accent"
      >
        <Menu aria-hidden className="size-5" />
      </button>

      <dialog
        ref={dialogRef}
        id={MENU_ID}
        aria-label="Main menu"
        onClose={() => setOpen(false)}
        onClick={onBackdropClick}
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[min(20rem,86vw)] max-w-none bg-card p-0 text-foreground shadow-2xl backdrop:bg-deep/60 backdrop:backdrop-blur-sm open:flex open:flex-col motion-safe:open:animate-in motion-safe:open:slide-in-from-right motion-safe:open:duration-300"
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-hairline px-4">
          <Wordmark />
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="inline-flex size-11 items-center justify-center rounded-full border border-border bg-card transition-colors hover:bg-accent"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>

        <nav aria-label="Main" className="flex flex-1 flex-col justify-center overflow-y-auto px-6 py-8">
          <ul className="flex flex-col gap-2 text-center">
            {navLinks.map(({ href, label }) => {
              const current = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={current ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex h-14 items-center justify-center rounded-2xl font-heading text-xl font-semibold transition-colors",
                      current
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground hover:bg-accent",
                    )}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="shrink-0 border-t border-hairline p-6">
          <Link
            href="/chat"
            onClick={() => setOpen(false)}
            className={cn(buttonVariants({ variant: "highlight", size: "lg" }), "w-full")}
          >
            Try the demo
          </Link>
        </div>
      </dialog>
    </>
  );
}

// Shown while the current path streams in: the same button, not yet interactive.
export function MobileNavFallback() {
  return (
    <button
      type="button"
      disabled
      aria-label="Open menu"
      className="inline-flex size-11 items-center justify-center rounded-full border border-border bg-card"
    >
      <Menu aria-hidden className="size-5" />
    </button>
  );
}
