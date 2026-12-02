import type { Metadata } from "next";

import { SprintsWorkspace } from "@/components/sprints/sprints-workspace";

export const metadata: Metadata = { title: "Sprints" };

export default function SprintsPage() {
  return (
    <>
      <h1 className="sr-only">Sprints</h1>
      <SprintsWorkspace mode="detail" />
    </>
  );
}
