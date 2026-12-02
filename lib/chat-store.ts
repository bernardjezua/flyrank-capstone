import type { UIMessage } from "ai";
import { useSyncExternalStore } from "react";

import {
  createConversation,
  initialHistory,
  removeConversation,
  saveMessages,
  selectConversation,
  startNewChat,
  deriveTitle,
  type ChatHistory,
} from "@/lib/chat-history";

const KEY = "sprintwise-chat-v2";
const LEGACY_KEY = "sprintwise-chat-v1"; // a single conversation

// null until the browser has loaded it: always the case on the server and the
// first client render, so server and client markup match.
let state: ChatHistory | null = null;
const listeners = new Set<() => void>();

function read(): ChatHistory {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ChatHistory>;
      if (Array.isArray(parsed.conversations) && parsed.conversations.length > 0) {
        const activeId = parsed.conversations.some((c) => c.id === parsed.activeId)
          ? (parsed.activeId as string)
          : parsed.conversations[0].id;
        return { conversations: parsed.conversations, activeId };
      }
    }
    // Carry over the single conversation the first version of the assistant saved.
    const legacy = window.localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const messages = JSON.parse(legacy) as UIMessage[];
      if (Array.isArray(messages) && messages.length > 0) {
        const conversation = { ...createConversation(), messages, title: deriveTitle(messages) };
        return { conversations: [conversation], activeId: conversation.id };
      }
    }
  } catch {
    // Corrupt or blocked storage: start fresh.
  }
  return initialHistory();
}

function getSnapshot(): ChatHistory | null {
  if (typeof window === "undefined") return null;
  state ??= read();
  return state;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function commit(next: ChatHistory) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked: the chat keeps working for this session.
  }
  listeners.forEach((l) => l());
}

function current(): ChatHistory {
  const s = getSnapshot();
  if (!s) throw new Error("Chat history is only available in the browser");
  return s;
}

export function useChatHistory(): ChatHistory | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

export const chatActions = {
  newChat: () => commit(startNewChat(current())),
  select: (id: string) => commit(selectConversation(current(), id)),
  remove: (id: string) => commit(removeConversation(current(), id)),
  save: (id: string, messages: UIMessage[]) => commit(saveMessages(current(), id, messages)),
};
