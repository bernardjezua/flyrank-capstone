import type { UIMessage } from "ai";
import { describe, expect, it } from "vitest";

import {
  createConversation,
  deriveTitle,
  initialHistory,
  NEW_CHAT_TITLE,
  removeConversation,
  saveMessages,
  selectConversation,
  startNewChat,
} from "@/lib/chat-history";

const user = (text: string, id = text): UIMessage => ({
  id,
  role: "user",
  parts: [{ type: "text", text }],
});

describe("deriveTitle", () => {
  it("is 'New chat' until the user says something", () => {
    expect(deriveTitle([])).toBe(NEW_CHAT_TITLE);
  });

  it("uses the first user message, collapsed and shortened", () => {
    expect(deriveTitle([user("Scope   a\nsprint")])).toBe("Scope a sprint");
    const long = deriveTitle([user("a".repeat(100))]);
    expect(long.length).toBe(40);
    expect(long.endsWith("…")).toBe(true);
  });
});

describe("conversation list", () => {
  it("does not stack blank chats when you press New chat twice", () => {
    const h = initialHistory();
    expect(startNewChat(h)).toBe(h);
  });

  it("adds a fresh chat on top once the current one has messages", () => {
    const h = saveMessages(initialHistory(), initialHistory().activeId, []);
    const first = h.conversations[0];
    const filled = saveMessages(h, first.id, [user("Plan my week")]);
    const next = startNewChat(filled);
    expect(next.conversations).toHaveLength(2);
    expect(next.activeId).toBe(next.conversations[0].id);
    expect(next.conversations[0].messages).toEqual([]);
    expect(next.conversations[1].title).toBe("Plan my week");
  });

  it("saving updates the title and keeps other chats untouched", () => {
    const a = createConversation();
    const b = { ...createConversation(), messages: [user("Old chat")], title: "Old chat" };
    const h = { conversations: [a, b], activeId: a.id };
    const saved = saveMessages(h, a.id, [user("Retro ideas")]);
    expect(saved.conversations[0].title).toBe("Retro ideas");
    expect(saved.conversations[1]).toBe(b);
  });

  it("switching away from a blank chat discards it", () => {
    const blank = createConversation();
    const kept = { ...createConversation(), messages: [user("Keep me")], title: "Keep me" };
    const h = { conversations: [blank, kept], activeId: blank.id };
    const next = selectConversation(h, kept.id);
    expect(next.activeId).toBe(kept.id);
    expect(next.conversations.map((c) => c.id)).toEqual([kept.id]);
  });

  it("ignores selecting a chat that does not exist", () => {
    const h = initialHistory();
    expect(selectConversation(h, "nope")).toBe(h);
  });

  it("deleting the active chat selects another, and the last one resets to blank", () => {
    const a = { ...createConversation(), messages: [user("A")], title: "A" };
    const b = { ...createConversation(), messages: [user("B")], title: "B" };
    const h = { conversations: [a, b], activeId: a.id };

    const afterA = removeConversation(h, a.id);
    expect(afterA.conversations).toHaveLength(1);
    expect(afterA.activeId).toBe(b.id);

    const empty = removeConversation(afterA, b.id);
    expect(empty.conversations).toHaveLength(1);
    expect(empty.conversations[0].messages).toEqual([]);
    expect(empty.activeId).toBe(empty.conversations[0].id);
  });
});
