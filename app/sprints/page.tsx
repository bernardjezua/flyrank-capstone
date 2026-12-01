import type { Metadata } from "next";
import Link from "next/link";

import { PagePlaceholder } from "@/components/page-placeholder";

export const metadata: Metadata = { title: "Sprints" };

export default function SprintsPage() {
  return (
    <PagePlaceholder
      title="Sprints"
      description="All of your sprints, past and current."
    >
      <ul className="flex flex-col gap-2 text-primary underline underline-offset-4">
        <li>
          <Link href="/sprints/new">Plan a new sprint</Link>
        </li>
        <li>
          <Link href="/sprints/demo">Example sprint</Link>
        </li>
      </ul>
    </PagePlaceholder>
  );
}
