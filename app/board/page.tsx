import type { Metadata } from "next";

import { PagePlaceholder } from "@/components/page-placeholder";

export const metadata: Metadata = { title: "Board" };

export default function BoardPage() {
  return (
    <PagePlaceholder
      title="Board"
      description="Backlog, to do, in progress, review and done columns for the current sprint."
    />
  );
}
