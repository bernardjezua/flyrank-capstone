import type { Metadata } from "next";

import { SprintsWorkspace } from "@/components/sprints/sprints-workspace";

export const metadata: Metadata = { title: "New sprint" };

export default function NewSprintPage() {
  return (
    <>
      <h1 className="sr-only">New sprint</h1>
      <SprintsWorkspace mode="new" />
    </>
  );
}
