"use client";

import { PanelLeft, X } from "lucide-react";
import { useCallback, useState, type KeyboardEvent, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * The app frame shared by the coach, the board and the sprints: a list on the
 * left, a large working area on the right, full height under the header.
 * On phones the list becomes a drawer opened from a bar above the content.
 */
export function WorkspaceShell({
  listLabel,
  title,
  sidebar,
  mobileAction,
  children,
}: {
  /** Names the list, for example "Sprints" or "Chats". */
  listLabel: string;
  /** Shown in the mobile bar. */
  title: string;
  /** Receives a function that closes the drawer, to call after choosing an item. */
  sidebar: (closeDrawer: () => void) => ReactNode;
  mobileAction?: ReactNode;
  children: ReactNode;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") setDrawerOpen(false);
  }

  return (
    <div
      data-workspace=""
      onKeyDown={onKeyDown}
      className="relative mx-auto flex h-[calc(100dvh-4.1rem)] w-full max-w-[110rem] border-b border-hairline bg-background"
    >
      <aside
        id="workspace-list"
        aria-label={listLabel}
        className={cn(
          "absolute inset-0 z-20 flex-col bg-card lg:static lg:z-auto lg:flex lg:w-80 lg:shrink-0 lg:border-r lg:border-hairline",
          drawerOpen ? "flex" : "hidden",
        )}
      >
        <div className="flex justify-end px-3 pt-3 lg:hidden">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Close ${listLabel.toLowerCase()} list`}
            onClick={closeDrawer}
          >
            <X aria-hidden />
          </Button>
        </div>
        {sidebar(closeDrawer)}
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 border-b border-hairline px-3 py-2 lg:hidden">
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-expanded={drawerOpen}
            aria-controls="workspace-list"
            onClick={() => setDrawerOpen(true)}
          >
            <PanelLeft aria-hidden />
            {listLabel}
          </Button>
          <p className="min-w-0 flex-1 truncate text-center font-semibold">{title}</p>
          {mobileAction}
        </div>
        {children}
      </section>
    </div>
  );
}
