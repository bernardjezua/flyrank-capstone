"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const links = [
  { href: "/board", label: "Board" },
  { href: "/chat", label: "Chat" },
  { href: "/sprints", label: "Sprints" },
  { href: "/settings", label: "Settings" },
  { href: "/health", label: "Health" },
] as const;

function NavList({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Main">
      <ul className="flex flex-wrap items-center gap-0.5 sm:gap-1">
        {links.map(({ href, label }) => {
          const current =
            pathname === href || !!pathname?.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-md px-2 text-sm sm:px-3 font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
                  current && "bg-accent text-accent-foreground",
                )}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SiteNav() {
  return <NavList pathname={usePathname()} />;
}

// Same links without the current-page state, shown while the path streams in.
export function SiteNavFallback() {
  return <NavList pathname={null} />;
}
