import type { UIMessage } from "ai";

/**
 * Pure logic for the assistant's conversation list. No browser APIs here, so it
 * runs in tests and on the server. The localStorage store lives in chat-store.ts.
 */

export const NEW_CHAT_TITLE = "New chat";
const TITLE_MAX = 40;

export type Conversation = {
  id: string;
  title: string;
  updatedAt: number;
  messages: UIMessage[];
};

export type ChatHistory = {
  conversations: Conversation[];
  activeId: string;
};

export function textOfMessage(message: UIMessage): string {
  return message.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("");
}

/** The first thing the user said, shortened, or "New chat" while empty. */
export function deriveTitle(messages: UIMessage[]): string {
  const first = messages.find((m) => m.role === "user");
  const text = first ? textOfMessage(first).replace(/\s+/g, " ").trim() : "";
  if (!text) return NEW_CHAT_TITLE;
  return text.length > TITLE_MAX ? `${text.slice(0, TITLE_MAX - 1).trimEnd()}…` : text;
}

export function createConversation(now = Date.now()): Conversation {
  return { id: crypto.randomUUID(), title: NEW_CHAT_TITLE, updatedAt: now, messages: [] };
}

export function initialHistory(now = Date.now()): ChatHistory {
  const first = createConversation(now);
  return { conversations: [first], activeId: first.id };
}

/** Drops empty conversations except the one we are keeping, so "New chat" never piles up. */
function pruneEmpty(conversations: Conversation[], keepId: string): Conversation[] {
  return conversations.filter((c) => c.id === keepId || c.messages.length > 0);
}

export function startNewChat(history: ChatHistory, now = Date.now()): ChatHistory {
  const active = history.conversations.find((c) => c.id === history.activeId);
  // Already looking at a blank chat: there is nothing to add.
  if (active && active.messages.length === 0) return history;
  const fresh = createConversation(now);
  return {
    conversations: [fresh, ...pruneEmpty(history.conversations, fresh.id)],
    activeId: fresh.id,
  };
}

export function selectConversation(history: ChatHistory, id: string): ChatHistory {
  if (!history.conversations.some((c) => c.id === id)) return history;
  return { conversations: pruneEmpty(history.conversations, id), activeId: id };
}

export function saveMessages(
  history: ChatHistory,
  id: string,
  messages: UIMessage[],
  now = Date.now(),
): ChatHistory {
  return {
    ...history,
    conversations: history.conversations.map((c) =>
      c.id === id ? { ...c, messages, title: deriveTitle(messages), updatedAt: now } : c,
    ),
  };
}

export function removeConversation(history: ChatHistory, id: string, now = Date.now()): ChatHistory {
  const remaining = history.conversations.filter((c) => c.id !== id);
  if (remaining.length === 0) return initialHistory(now);
  const activeId =
    history.activeId === id ? remaining[0].id : history.activeId;
  return { conversations: remaining, activeId };
}
