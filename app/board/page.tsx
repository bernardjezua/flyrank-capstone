import type { Metadata } from "next";

import { Board } from "@/components/board/board";

export const metadata: Metadata = {
  title: "Board",
  description: "Plan and track your sprint cards across five columns.",
};

export default function BoardPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold">Sprint board</h1>
      <Board />
    </div>
  );
}
