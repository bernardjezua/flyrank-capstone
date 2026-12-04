"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Container } from "@/components/container";
import { buttonVariants } from "@/components/ui/button";
import { Wordmark } from "@/components/wordmark";

const columns = [
  {
    title: "Plan",
    links: [
      { href: "/board", label: "Board" },
      { href: "/sprints", label: "Sprints" },
      { href: "/sprints/new", label: "New sprint" },
    ],
  },
  {
    title: "More",
    links: [
      { href: "/chat", label: "Chat" },
      { href: "/settings", label: "Settings" },
      { href: "/health", label: "Health check" },
    ],
  },
] as const;

/** Sign in and get started are just the box: no footer on them. */
const BARE_ROUTES = ["/login", "/signup"];

export function SiteFooter() {
  const pathname = usePathname();
  if (BARE_ROUTES.includes(pathname)) return null;
  return (
    <footer className="bg-primary text-primary-foreground [--ring:var(--highlight)]">
      <Container className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
        <div className="flex flex-col items-start gap-4 sm:col-span-2 lg:col-span-1">
          <Wordmark onDark />
          <p className="max-w-xs text-primary-foreground/85">
            A personal sprint tracker. Plan the week, move the work, review what
            happened.
          </p>
          <Link
            href="/chat"
            className={buttonVariants({ variant: "highlight" })}
          >
            Try the demo
          </Link>
        </div>

        {columns.map(({ title, links }) => (
          <nav key={title} aria-labelledby={`footer-${title}`}>
            <h2
              id={`footer-${title}`}
              className="text-base font-semibold text-highlight"
            >
              {title}
            </h2>
            <ul className="mt-3 flex flex-col gap-1">
              {links.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="inline-flex h-10 items-center text-primary-foreground/90 underline-offset-4 transition-colors hover:text-primary-foreground hover:underline"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </Container>
    </footer>
  );
}
