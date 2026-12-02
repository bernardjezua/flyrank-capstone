"use client";

import { MessageSquare, Plus, Trash2 } from "lucide-react";
import { useCallback, useState } from "react";

import { Chat } from "@/components/chat/chat";
import { Button } from "@/components/ui/button";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { NEW_CHAT_TITLE } from "@/lib/chat-history";
import { chatActions, useChatHistory } from "@/lib/chat-store";
import { cn } from "@/lib/utils";

/** The coach: saved conversations on the left, one big conversation on the right. */
export function ChatWorkspace() {
  const history = useChatHistory();
  const [busy, setBusy] = useState(false);

  const activeId = history?.activeId;
  const persist = useCallback(
    (messages: Parameters<typeof chatActions.save>[1]) => {
      if (activeId) chatActions.save(activeId, messages);
    },
    [activeId],
  );

  if (!history) {
    return (
      <p role="status" className="mx-auto max-w-3xl px-4 py-10 text-muted-foreground">
        Loading your chats…
      </p>
    );
  }

  const active = history.conversations.find((c) => c.id === history.activeId)!;
  const sorted = [...history.conversations].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <WorkspaceShell
      listLabel="Chats"
      title={active.title === NEW_CHAT_TITLE ? "Sprint coach" : active.title}
      mobileAction={
        <Button type="button" size="sm" disabled={busy} onClick={() => chatActions.newChat()}>
          <Plus aria-hidden />
          New
        </Button>
      }
      sidebar={(closeDrawer) => (
        <>
          <div className="px-4 pt-2 pb-3 lg:pt-4">
            <p className="font-heading text-xl font-semibold">Sprint coach</p>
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
                      "flex items-center gap-1 rounded-2xl pr-1 transition-colors",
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
                      className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-2xl px-3 text-left disabled:opacity-60"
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
                        onClick={() => chatActions.remove(c.id)}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
          <p className="border-t border-hairline px-4 py-3 text-sm text-muted-foreground">
            Chats are saved in this browser only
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
    </WorkspaceShell>
  );
}
