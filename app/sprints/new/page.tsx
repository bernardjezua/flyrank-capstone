import type { Metadata } from "next";

import { PagePlaceholder } from "@/components/page-placeholder";

export const metadata: Metadata = { title: "New sprint" };

export default function NewSprintPage() {
  return (
    <PagePlaceholder
      title="New sprint"
      description="Name your sprint, set its dates and goal."
    />
  );
}
