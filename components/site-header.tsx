import Link from "next/link";

import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { Wordmark } from "@/components/wordmark";

export function SiteHeader() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-4">
        <Link href="/" aria-label="Sprintwise home" className="rounded-md">
          <Wordmark />
        </Link>
        <div className="flex items-center gap-2">
          <nav aria-label="Main">
            <Link
              href="/board"
              className={buttonVariants({ variant: "ghost", size: "lg" })}
            >
              Board
            </Link>
          </nav>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
