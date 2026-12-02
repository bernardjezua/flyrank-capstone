import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { SprintList } from "@/components/sprints/sprint-list";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Sprints" };

export default function SprintsPage() {
  return (
    <>
      <PageHeader
        title="Sprints"
        description="All of your sprints, past and current."
        actions={
          <Link href="/sprints/new" className={buttonVariants({ size: "lg" })}>
            New sprint
          </Link>
        }
      />
      <SprintList />
    </>
  );
}
