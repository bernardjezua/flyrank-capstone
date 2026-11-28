import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export default function Home() {
  return (
    <section className="flex max-w-prose flex-col items-start gap-4">
      <h1 className="text-4xl font-bold">Track every sprint, calmly.</h1>
      <p className="text-lg text-muted-foreground">
        Sprintwise keeps your work sprints in one place, on a simple board.
      </p>
      <Link href="/board" className={buttonVariants({ size: "lg" })}>
        Open the board
      </Link>
    </section>
  );
}
