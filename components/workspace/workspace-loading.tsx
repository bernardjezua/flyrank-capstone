/**
 * Shown for the single frame before browser data is available. It fills the
 * same space as the workspace and carries the same marker, so the page does
 * not jump and the footer is already hidden.
 */
export function WorkspaceLoading({ label }: { label: string }) {
  return (
    <div
      data-workspace=""
      className="flex h-[calc(100dvh-4.1rem)] w-full items-center justify-center bg-background"
    >
      <p role="status" className="text-muted-foreground">
        {label}
      </p>
    </div>
  );
}
