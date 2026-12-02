import Link from "next/link";
import { Suspense } from "react";

import { MobileNav, MobileNavFallback } from "@/components/mobile-nav";
import { SiteNav, SiteNavFallback } from "@/components/site-nav";
import { buttonVariants } from "@/components/ui/button";
import { Wordmark } from "@/components/wordmark";

/**
 * One header for every page: the same height, the same edge padding, the same
 * links. It is full width so it lines up with the sidebars on the app screens.
 */
export function SiteHeader() {
  return (
    <header className="relative z-30 border-b border-hairline bg-card">
      <div className="flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="Sprintwise home" className="rounded-xl">
          <Wordmark />
        </Link>

        {/* From md up the links sit in the bar; below that they fold into a menu. */}
        <div className="hidden items-center gap-4 md:flex">
          <Suspense fallback={<SiteNavFallback />}>
            <SiteNav />
          </Suspense>
          <Link
            href="/chat"
            className={buttonVariants({ variant: "highlight", size: "sm" })}
          >
            Try the demo
          </Link>
        </div>

        <div className="md:hidden">
          <Suspense fallback={<MobileNavFallback />}>
            <MobileNav />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
