import type { Metadata } from "next";

import { Board } from "@/components/board/board";

export const metadata: Metadata = { title: "Board" };

export default function BoardPage() {
  return (
    <>
      <h1 className="sr-only">Board</h1>
      <Board />
    </>
  );
}
