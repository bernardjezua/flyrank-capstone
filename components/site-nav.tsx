"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useAuth } from "@/components/auth/auth-provider";
import { cn } from "@/lib/utils";

const navLinks = [
  { href: "/board", label: "Board" },
  { href: "/sprints", label: "Sprints" },
  { href: "/chat", label: "Chat" },
  { href: "/settings", label: "Settings" },
  { href: "/health", label: "Health" },
] as const;

/** Members reach Settings from their account button, so it leaves the bar for them. */
export function useNavLinks() {
  const member = useAuth().status === "member";
  return member ? navLinks.filter((l) => l.href !== "/settings") : navLinks;
}

function NavList({ pathname }: { pathname: string | null }) {
  const links = useNavLinks();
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
                  "inline-flex h-11 items-center rounded-full px-3 text-sm font-semibold transition-colors sm:px-3",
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
  );
}

export function SiteNav() {
  return <NavList pathname={usePathname()} />;
}

// Same links without the current-page state, shown while the path streams in.
export function SiteNavFallback() {
  return <NavList pathname={null} />;
}
