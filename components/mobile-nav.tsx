"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { navLinks } from "@/components/site-nav";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MENU_ID = "mobile-menu";

/**
 * The small-screen menu: a button in the header that drops a compact panel
 * straight under it. The panel only takes the height it needs, centered links
 * and one button, and the page behind it is dimmed, not hidden.
 *
 * It remembers which page it was opened on, so navigating anywhere closes it.
 */
export function MobileNav() {
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn !== null && openOn === pathname;

  function close() {
    setOpenOn(null);
  }

  // Escape closes the menu wherever focus happens to be.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenOn(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // The page behind the panel should not scroll.
  useEffect(() => {
    if (!open) return;
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = previous;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={MENU_ID}
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpenOn(open ? null : pathname)}
        className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-card transition-colors hover:bg-accent"
      >
        {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
      </button>

      {open && (
        <>
          {/* Dims the page under the header; tapping it closes the menu. */}
          <button
            type="button"
            aria-label="Close menu"
            tabIndex={-1}
            onClick={close}
            className="fixed inset-x-0 top-16 bottom-0 z-30 bg-deep/40 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200"
          />
          <nav
            id={MENU_ID}
            aria-label="Main"
            className="absolute inset-x-0 top-full z-40 border-b border-hairline bg-card shadow-lg motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-2 motion-safe:duration-200"
          >
            <ul className="flex flex-col gap-1 p-3 text-center">
              {navLinks.map(({ href, label }) => {
                const current = pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={current ? "page" : undefined}
                      onClick={close}
                      className={cn(
                        "flex h-11 items-center justify-center rounded-xl text-base font-semibold transition-colors",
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
              <li className="pt-2">
                <Link
                  href="/chat"
                  onClick={close}
                  className={cn(buttonVariants({ variant: "highlight" }), "w-full")}
                >
                  Try the demo
                </Link>
              </li>
            </ul>
          </nav>
        </>
      )}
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
      className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-card"
    >
      <Menu aria-hidden className="size-5" />
    </button>
  );
}
