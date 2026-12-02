import type { Metadata } from "next";

import { SprintDetail } from "@/components/sprints/sprint-detail";

export const metadata: Metadata = { title: "Sprint details" };

export default async function SprintPage({
  params,
}: PageProps<"/sprints/[id]">) {
  const { id } = await params;
  return <SprintDetail id={id} />;
}
