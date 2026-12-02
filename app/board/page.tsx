import type { Metadata } from "next";

import { Board } from "@/components/board/board";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Board" };

export default function BoardPage() {
  return (
    <>
      <PageHeader
        title="Board"
        description="Backlog, to do, in progress, review and done for the current sprint."
      />
      <Board />
    </>
  );
}
