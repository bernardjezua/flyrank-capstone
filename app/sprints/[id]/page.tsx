import type { Metadata } from "next";

import { SprintsWorkspace } from "@/components/sprints/sprints-workspace";

export const metadata: Metadata = { title: "Sprint details" };

export default async function SprintPage({
  params,
}: PageProps<"/sprints/[id]">) {
  const { id } = await params;
  return (
    <>
      <h1 className="sr-only">Sprint details</h1>
      <SprintsWorkspace mode="detail" id={id} />
    </>
  );
}
