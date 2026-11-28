import type { Metadata } from "next";

import { Board } from "@/components/board/board";

export const metadata: Metadata = {
  title: "Sprint board",
  description:
    "Plan and track your work sprint on a five-column board, from backlog to done.",
};

export default function BoardPage() {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex max-w-prose flex-col gap-2">
        <h1 className="text-3xl font-bold">Sprint board</h1>
        <p className="text-muted-foreground">
          Add tasks and move them from backlog to done. Your board is saved in
          this browser.
        </p>
      </header>
      <Board />
    </div>
  );
}
