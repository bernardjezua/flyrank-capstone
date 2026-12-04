"use client";

import { MessageSquare, Plus, Trash2 } from "lucide-react";
import { useCallback, useState } from "react";

import { Chat } from "@/components/chat/chat";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { WorkspaceLoading } from "@/components/workspace/workspace-loading";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { NEW_CHAT_TITLE } from "@/lib/chat-history";
import { chatActions, useChatHistory } from "@/lib/chat-store";
import { cn } from "@/lib/utils";

/** The assistant: saved conversations on the left, one big conversation on the right. */
export function ChatWorkspace() {
  const history = useChatHistory();
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState<{ id: string; title: string } | null>(null);

  const activeId = history?.activeId;
  const persist = useCallback(
    (messages: Parameters<typeof chatActions.save>[1]) => {
      if (activeId) chatActions.save(activeId, messages);
    },
    [activeId],
  );

  if (!history) {
    return (
      <WorkspaceLoading label="Loading your chats…" />
    );
  }

  const active = history.conversations.find((c) => c.id === history.activeId)!;
  const sorted = [...history.conversations].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <WorkspaceShell
      listLabel="Chats"
      title={active.title === NEW_CHAT_TITLE ? "Sprint assistant" : active.title}
      mobileAction={
        <Button type="button" size="sm" disabled={busy} onClick={() => chatActions.newChat()}>
          <Plus aria-hidden />
          New
        </Button>
      }
      sidebar={(closeDrawer) => (
        <>
          <div className="px-4 pt-2 pb-3 lg:pt-4">
            <p className="font-heading text-base font-semibold">Sprint assistant</p>
          </div>
          <div className="px-4 pb-3">
            <Button
              type="button"
              className="w-full"
              disabled={busy}
              onClick={() => {
                chatActions.newChat();
                closeDrawer();
              }}
            >
              <Plus aria-hidden />
              New chat
            </Button>
          </div>
          <nav aria-label="Saved chats" className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
            <ul className="flex flex-col gap-1">
              {sorted.map((c) => {
                const isActive = c.id === active.id;
                return (
                  <li
                    key={c.id}
                    className={cn(
                      "flex items-center gap-1 rounded-xl pr-1 transition-colors",
                      isActive ? "bg-accent" : "hover:bg-accent/60",
                    )}
                  >
                    <button
                      type="button"
                      disabled={busy}
                      aria-current={isActive ? "true" : undefined}
                      onClick={() => {
                        chatActions.select(c.id);
                        closeDrawer();
                      }}
                      className="flex min-h-9 min-w-0 flex-1 items-center gap-2.5 rounded-xl px-3 text-left text-sm disabled:opacity-60"
                    >
                      <MessageSquare aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                      <span className={cn("truncate", isActive && "font-semibold")}>{c.title}</span>
                    </button>
                    {c.messages.length > 0 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={busy}
                        aria-label={`Delete chat “${c.title}”`}
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => setToDelete(c)}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
            {sorted.every((c) => c.messages.length === 0) && (
              <p className="px-3 py-2 text-sm text-muted-foreground">
                No saved chats yet. Ask about your sprint and the conversation is saved here.
              </p>
            )}
          </nav>
          <p className="border-t border-hairline px-4 py-3 text-xs text-muted-foreground">
            Saved in this browser
          </p>
        </>
      )}
    >
      <Chat
        key={active.id}
        id={active.id}
        initialMessages={active.messages}
        onPersist={persist}
        onBusyChange={setBusy}
      />
      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => !open && setToDelete(null)}
        title="Delete this chat?"
        description={`“${toDelete?.title ?? ""}” and all its messages will be deleted from this browser. This can't be undone.`}
        confirmLabel="Delete chat"
        onConfirm={() => {
          if (toDelete) chatActions.remove(toDelete.id);
        }}
      />
    </WorkspaceShell>
  );
}
