import Link from "next/link";

import { Container } from "@/components/container";
import { EmptyState } from "@/components/empty-state";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <Container className="py-16">
      <EmptyState
        title="That page doesn't exist"
        text="The link may be old or mistyped. Pick up where you left off instead."
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/board" className={buttonVariants()}>
              Open the board
            </Link>
            <Link href="/chat" className={buttonVariants({ variant: "outline" })}>
              Ask the assistant
            </Link>
          </div>
        }
      />
    </Container>
  );
}
