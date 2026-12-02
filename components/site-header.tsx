import Link from "next/link";
import { Suspense } from "react";

import { Container } from "@/components/container";
import { SiteNav, SiteNavFallback } from "@/components/site-nav";
import { buttonVariants } from "@/components/ui/button";
import { Wordmark } from "@/components/wordmark";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  return (
    <header className="border-b border-hairline bg-card">
      <Container className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
        <Link
          href="/"
          aria-label="Sprintwise home"
          className="order-1 rounded-xl"
        >
          <Wordmark />
        </Link>
        <Link
          href="/chat"
          className={cn(
            buttonVariants({ variant: "highlight", size: "sm" }),
            "order-2 md:order-3",
          )}
        >
          Try the demo
        </Link>
        <div className="order-3 -mx-2.5 w-full md:order-2 md:mx-0 md:w-auto md:flex-1 md:pl-6">
          <Suspense fallback={<SiteNavFallback />}>
            <SiteNav />
          </Suspense>
        </div>
      </Container>
    </header>
  );
}
