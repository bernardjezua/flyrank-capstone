"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { ArrowDown, ArrowUp, RotateCcw, Square } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type SubmitEvent,
} from "react";

import { Markdown } from "@/components/chat/markdown";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { LogoMark } from "@/components/wordmark";

const STORAGE_KEY = "sprintwise-chat-v1";
// How close to the bottom still counts as "at the bottom", in px.
const PIN_THRESHOLD = 64;
const MAX_INPUT_CHARS = 4000;

const SUGGESTIONS = [
  "Help me scope a one-week sprint",
  "Break 'launch a landing page' into tasks",
  "Give me a quick retro template",
];

// Created once: a stable transport keeps useChat from resetting between renders.
const transport = new DefaultChatTransport({ api: "/api/chat" });

function textOf(message: UIMessage) {
  return message.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("");
}

function loadMessages(): UIMessage[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as UIMessage[]) : [];
  } catch {
    return [];
  }
}

function saveMessages(messages: UIMessage[]) {
  try {
    if (messages.length) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Storage can be blocked or full. The chat still works without it.
  }
}

function ThinkingDots() {
  return (
    <span className="flex h-6 items-center gap-1" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="size-2 rounded-full bg-muted-foreground motion-safe:animate-pulse"
          style={{ animationDelay: `${i * 160}ms` }}
        />
      ))}
    </span>
  );
}

const enter = "motion-safe:animate-in motion-safe:fade-in-0 duration-200";

export function Chat({
  className = "h-[calc(100dvh-13rem)] min-h-96 max-w-3xl",
}: {
  /** Sets the height and max width. The default fills the viewport. */
  className?: string;
}) {
  const {
    messages,
    sendMessage,
    status,
    stop,
    error,
    regenerate,
    setMessages,
    clearError,
  } = useChat({ transport });

  const [input, setInput] = useState("");
  const [stopped, setStopped] = useState(false);
  const [showJump, setShowJump] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // A ref, not state: it is read on every streamed chunk and must not re-render.
  const pinnedRef = useRef(true);
  // Saving starts at the first user action, so mounting can never overwrite
  // saved history with the empty initial state before it is restored.
  const interactedRef = useRef(false);

  const busy = status === "submitted" || status === "streaming";
  const last = messages.at(-1);

  // Restore the conversation after mount so server and first client render match.
  useEffect(() => {
    setMessages(loadMessages());
  }, [setMessages]);

  // Persist only between turns, so we never write a half-streamed message.
  // A stopped reply is saved with whatever text had arrived.
  useEffect(() => {
    if (interactedRef.current && !busy) saveMessages(messages);
  }, [busy, messages]);

  // Follow the stream only while the reader is already at the bottom.
  useEffect(() => {
    const el = scrollRef.current;
    if (el && pinnedRef.current) el.scrollTop = el.scrollHeight;
  }, [messages, status]);

  function handleScroll() {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom =
      el.scrollHeight - el.scrollTop - el.clientHeight <= PIN_THRESHOLD;
    pinnedRef.current = atBottom;
    setShowJump(!atBottom);
  }

  // Release the pin the instant the user scrolls up, before the next token lands.
  function handleWheel(event: { deltaY: number }) {
    if (event.deltaY < 0) pinnedRef.current = false;
  }

  function jumpToLatest() {
    const el = scrollRef.current;
    if (!el) return;
    pinnedRef.current = true;
    setShowJump(false);
    el.scrollTop = el.scrollHeight;
    textareaRef.current?.focus();
  }

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    interactedRef.current = true;
    setStopped(false);
    clearError();
    pinnedRef.current = true;
    setShowJump(false);
    sendMessage({ text: trimmed });
    setInput("");
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    send(input);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter sends, Shift+Enter adds a line. Ignore Enter while an IME composes.
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      send(input);
    }
  }

  function handleStop() {
    stop();
    setStopped(true);
    textareaRef.current?.focus();
  }

  function handleNewChat() {
    interactedRef.current = true;
    setMessages([]);
    setStopped(false);
    clearError();
    pinnedRef.current = true;
    setShowJump(false);
    textareaRef.current?.focus();
  }

  // Waiting means: sent, but no assistant text has arrived yet.
  const awaitingFirstToken =
    busy &&
    (last?.role === "user" || (last?.role === "assistant" && !textOf(last)));

  let announcement = "";
  if (error) announcement = "Something went wrong.";
  else if (status === "submitted") announcement = "The coach is thinking.";
  else if (status === "streaming") announcement = "The coach is responding.";
  else if (stopped) announcement = "Generation stopped.";
  else if (last?.role === "assistant") announcement = "Response complete.";

  // Assistant bubbles are keyed by the message before them, so the "thinking"
  // placeholder and the real reply are the same DOM node: the indicator hands
  // off to the first token instead of being swapped for it.
  const items = messages.flatMap((message, i) => {
    if (message.role === "user") {
      return [
        <li key={message.id} className={`flex justify-end ${enter}`}>
          <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 break-words whitespace-pre-wrap text-primary-foreground">
            <span className="sr-only">You: </span>
            {textOf(message)}
          </p>
        </li>,
      ];
    }
    const text = textOf(message);
    if (!text && !busy) return []; // stopped or failed before any text
    return [
      <li
        key={`reply-${messages[i - 1]?.id}`}
        className={`flex items-start gap-3 ${enter}`}
      >
        <LogoMark variant="tile" className="mt-0.5 size-8" />
        <div className="max-w-[88%] rounded-2xl rounded-tl-md bg-muted px-4 py-2.5 leading-relaxed">
          <span className="sr-only">Coach: </span>
          {text ? <Markdown text={text} /> : <ThinkingDots />}
        </div>
      </li>,
    ];
  });
  if (awaitingFirstToken && last?.role === "user") {
    items.push(
      <li key={`reply-${last.id}`} className="flex items-start gap-3">
        <LogoMark variant="tile" className="mt-0.5 size-8" />
        <div className="rounded-2xl rounded-tl-md bg-muted px-4 py-2.5">
          <span className="sr-only">The coach is thinking</span>
          <ThinkingDots />
        </div>
      </li>,
    );
  }

  return (
    <div
      className={`mx-auto flex w-full ${className} flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-hairline px-4 py-2">
        <p className="flex items-center gap-2 font-semibold">
          <LogoMark variant="tile" className="size-6" />
          Sprintwise Coach
        </p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleNewChat}
          disabled={busy || messages.length === 0}
        >
          <RotateCcw aria-hidden="true" />
          New chat
        </Button>
      </div>

      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          onWheel={handleWheel}
          tabIndex={0}
          role="log"
          aria-label="Conversation"
          aria-busy={busy}
          className="h-full overflow-y-auto overscroll-contain px-4 py-4"
        >
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-start justify-end gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="text-3xl">What are we planning?</h2>
                <p className="text-muted-foreground">
                  Scope a sprint, break down a task or run a retro
                </p>
              </div>
              <ul className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <li key={suggestion}>
                    <Button
                      type="button"
                      variant="outline"
                      size="wrap"
                      onClick={() => send(suggestion)}
                    >
                      {suggestion}
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <ul className="flex flex-col gap-4">{items}</ul>
          )}

          {stopped && !busy && (
            <p className="mt-3 text-sm text-muted-foreground">
              Stopped. Edit your question or send a new one
            </p>
          )}
          {error && (
            <div
              role="alert"
              className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-destructive p-3 text-sm font-medium text-destructive"
            >
              <span>Couldn&apos;t get a reply</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => regenerate()}
              >
                Retry
              </Button>
            </div>
          )}
        </div>

        {showJump && (
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={jumpToLatest}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 shadow-lg"
          >
            <ArrowDown aria-hidden="true" />
            Jump to latest
          </Button>
        )}
      </div>

      {/* One polite live region for state changes. The log itself stays quiet
          so screen readers are not flooded with every streamed token. */}
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-2 border-t border-hairline p-3"
      >
        <label htmlFor="chat-input" className="sr-only">
          Message to Sprintwise Coach
        </label>
        <Textarea
          id="chat-input"
          ref={textareaRef}
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Message the coach"
          maxLength={MAX_INPUT_CHARS}
          enterKeyHint="send"
          className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none"
        />
        {busy ? (
          <Button type="button" variant="outline" onClick={handleStop}>
            <Square aria-hidden="true" className="fill-current" />
            <span>
              Stop<span className="sr-only"> generating</span>
            </span>
          </Button>
        ) : (
          <Button type="submit" disabled={!input.trim()}>
            <ArrowUp aria-hidden="true" />
            <span>Send</span>
          </Button>
        )}
      </form>
    </div>
  );
}
