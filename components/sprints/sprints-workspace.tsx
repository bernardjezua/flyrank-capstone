"use client";

import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { SprintDetail } from "@/components/sprints/sprint-detail";
import { SprintForm } from "@/components/sprints/sprint-form";
import { SprintSidebar } from "@/components/sprints/sprint-sidebar";
import { buttonVariants } from "@/components/ui/button";
import { WorkspaceLoading } from "@/components/workspace/workspace-loading";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { actions, useSprintwise } from "@/lib/sprintwise";

/**
 * Sprints as a workspace: the list of sprints on the left, and either one
 * sprint's details or the new-sprint form on the right.
 */
export function SprintsWorkspace({
  mode,
  id,
}: {
  mode: "detail" | "new";
  /** The sprint to show. Falls back to the active sprint, then the newest. */
  id?: string;
}) {
  const data = useSprintwise();
  if (!data) {
    return (
      <WorkspaceLoading label="Loading your sprints…" />
    );
  }

  const selectedId =
    mode === "new" ? null : (id ?? data.activeSprintId ?? data.sprints[0]?.id ?? null);
  const selected = data.sprints.find((s) => s.id === selectedId);
  const title = mode === "new" ? "New sprint" : (selected?.name ?? "Sprints");

  return (
    <WorkspaceShell
      listLabel="Sprints"
      title={title}
      sidebar={(closeDrawer) => (
        <SprintSidebar
          data={data}
          selectedId={selectedId}
          hrefFor={(sprintId) => `/sprints/${sprintId}`}
          onSelect={actions.setActiveSprint}
          onNavigate={closeDrawer}
          footer={
            <Link href="/board" className="font-semibold underline-offset-4 hover:underline">
              Open the board
            </Link>
          }
        />
      )}
    >
      {mode === "new" ? (
        <SprintForm />
      ) : selectedId ? (
        <SprintDetail id={selectedId} />
      ) : (
        <div className="flex flex-1 items-center justify-center p-6">
          <EmptyState
            title="No sprints yet"
            text="A sprint is a short stretch of work with one goal. Plan your first one."
            action={
              <Link href="/sprints/new" className={buttonVariants({ size: "lg" })}>
                Plan a sprint
              </Link>
            }
          />
        </div>
      )}
    </WorkspaceShell>
  );
}
