import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { SprintForm } from "@/components/sprints/sprint-form";

export const metadata: Metadata = { title: "New sprint" };

export default function NewSprintPage() {
  return (
    <>
      <PageHeader
        title="New sprint"
        description="Name your sprint, set its dates and write its goal."
      />
      <SprintForm />
    </>
  );
}
