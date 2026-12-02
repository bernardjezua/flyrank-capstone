import Link from "next/link";
import { Suspense } from "react";

import { SiteNav, SiteNavFallback } from "@/components/site-nav";
import { Wordmark } from "@/components/wordmark";

export function SiteHeader() {
  return (
    <header className="border-b border-hairline">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2">
        <Link
          href="/"
          aria-label="Sprintwise home"
          className="order-1 rounded-md"
        >
          <Wordmark />
        </Link>
        <div className="order-2 -mx-3 w-full md:mx-0 md:w-auto">
          <Suspense fallback={<SiteNavFallback />}>
            <SiteNav />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
