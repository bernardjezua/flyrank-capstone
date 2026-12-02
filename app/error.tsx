"use client";

import Link from "next/link";
import { useEffect } from "react";

import { Container } from "@/components/container";
import { Button, buttonVariants } from "@/components/ui/button";

/** Catches a crash in any page below the root layout and offers a way back. */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Container className="py-20">
      <div role="alert" className="mx-auto flex max-w-md flex-col items-center gap-4 text-center">
        <h1 className="text-3xl">This page hit a problem</h1>
        <p className="text-muted-foreground">
          Your sprints are saved in this browser and weren&apos;t affected. Try again, or head back to the board.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button type="button" onClick={reset}>
            Try again
          </Button>
          <Link href="/board" className={buttonVariants({ variant: "outline" })}>
            Go to the board
          </Link>
        </div>
      </div>
    </Container>
  );
}
