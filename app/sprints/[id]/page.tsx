import type { Metadata } from "next";

import { PagePlaceholder } from "@/components/page-placeholder";

export const metadata: Metadata = { title: "Sprint details" };

export default async function SprintPage({
  params,
}: PageProps<"/sprints/[id]">) {
  const { id } = await params;

  return (
    <PagePlaceholder
      title="Sprint details"
      description={`Goal, dates and tasks for sprint "${id}".`}
    />
  );
}
