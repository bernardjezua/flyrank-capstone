"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { ArrowDown, ArrowUp, Square } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type SubmitEvent,
} from "react";

import { Markdown } from "@/components/chat/markdown";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/wordmark";
import { textOfMessage as textOf } from "@/lib/chat-history";

// How close to the bottom still counts as "at the bottom", in px.
const PIN_THRESHOLD = 64;
const MAX_INPUT_CHARS = 4000;

const SUGGESTIONS = [
  { title: "Scope a sprint", text: "Help me scope a one-week sprint" },
  { title: "Break down a task", text: "Break 'launch a landing page' into tasks" },
  { title: "Run a retro", text: "Give me a quick retro template" },
  { title: "Fix a stuck sprint", text: "My sprint is behind. What should I cut?" },
] as const;

// Created once: a stable transport keeps useChat from resetting between renders.
const transport = new DefaultChatTransport({ api: "/api/chat" });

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

/**
 * One conversation: messages, composer, stop button, scroll handling.
 * Mount it with a `key` per conversation so each gets its own useChat state.
 */
export function Chat({
  id,
  initialMessages,
  onPersist,
  onBusyChange,
}: {
  id: string;
  initialMessages: UIMessage[];
  /** Called with the full message list whenever a turn finishes or is stopped. */
  onPersist: (messages: UIMessage[]) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const { messages, sendMessage, status, stop, error, regenerate, clearError } =
    useChat({ id, transport, messages: initialMessages });

  const [input, setInput] = useState("");
  const [stopped, setStopped] = useState(false);
  const [showJump, setShowJump] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // A ref, not state: it is read on every streamed chunk and must not re-render.
  const pinnedRef = useRef(true);
  // Saving starts at the first user action, so opening a saved chat never
  // rewrites it and an empty chat is never saved.
  const interactedRef = useRef(false);

  const busy = status === "submitted" || status === "streaming";
  const last = messages.at(-1);

  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);

  // Persist only between turns, so we never write a half-streamed message.
  // A stopped reply is saved with whatever text had arrived.
  useEffect(() => {
    if (interactedRef.current && !busy) onPersist(messages);
  }, [busy, messages, onPersist]);

  // Land at the end of a restored conversation.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);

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
    interactedRef.current = true;
    stop();
    setStopped(true);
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
          <p className="max-w-[85%] rounded-3xl rounded-br-lg bg-primary px-5 py-3 text-base leading-relaxed break-words whitespace-pre-wrap text-primary-foreground sm:text-lg">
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
        <LogoMark variant="tile" className="mt-1 size-9" />
        <div className="min-w-0 max-w-[92%] rounded-3xl rounded-tl-lg border border-hairline bg-card px-5 py-4 text-base leading-relaxed shadow-sm sm:text-lg">
          <span className="sr-only">Coach: </span>
          {text ? <Markdown text={text} /> : <ThinkingDots />}
        </div>
      </li>,
    ];
  });
  if (awaitingFirstToken && last?.role === "user") {
    items.push(
      <li key={`reply-${last.id}`} className="flex items-start gap-3">
        <LogoMark variant="tile" className="mt-1 size-9" />
        <div className="rounded-3xl rounded-tl-lg border border-hairline bg-card px-5 py-4 shadow-sm">
          <span className="sr-only">The coach is thinking</span>
          <ThinkingDots />
        </div>
      </li>,
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          onWheel={handleWheel}
          tabIndex={0}
          role="log"
          aria-label="Conversation"
          aria-busy={busy}
          className="h-full overflow-y-auto overscroll-contain px-4 py-6 sm:px-8"
        >
          <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col">
            {messages.length === 0 ? (
              <div className="my-auto flex flex-col items-center gap-8 py-8 text-center">
                <div className="flex flex-col items-center gap-4">
                  <LogoMark variant="tile" className="size-16" />
                  <div className="flex flex-col gap-2">
                    <h2 className="text-3xl sm:text-4xl">What are we planning?</h2>
                    <p className="text-lg text-muted-foreground">
                      Scope a sprint, break down a task or run a retro
                    </p>
                  </div>
                </div>
                <ul className="grid w-full gap-3 sm:grid-cols-2">
                  {SUGGESTIONS.map(({ title, text }) => (
                    <li key={title} className="flex">
                      <button
                        type="button"
                        onClick={() => send(text)}
                        className="flex w-full flex-col items-start gap-1 rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition-[translate,box-shadow,background-color] duration-200 hover:-translate-y-0.5 hover:bg-accent hover:shadow-md"
                      >
                        <span className="font-heading text-lg font-semibold">{title}</span>
                        <span className="text-muted-foreground">{text}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <ul className="flex flex-col gap-5">{items}</ul>
            )}

            {stopped && !busy && (
              <p className="mt-4 text-sm text-muted-foreground">
                Stopped. Edit your question or send a new one
              </p>
            )}
            {error && (
              <div
                role="alert"
                className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-destructive bg-card p-4 font-medium text-destructive"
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
        </div>

        {showJump && (
          <Button
            type="button"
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

      <div className="px-4 pb-4 sm:px-8 sm:pb-6">
        <form
          onSubmit={handleSubmit}
          className="mx-auto flex w-full max-w-3xl items-end gap-2 rounded-3xl border border-border bg-card p-2 shadow-lg"
        >
          <label htmlFor="chat-input" className="sr-only">
            Message to Sprintwise Coach
          </label>
          <textarea
            id="chat-input"
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message the coach"
            maxLength={MAX_INPUT_CHARS}
            enterKeyHint="send"
            className="field-sizing-content max-h-48 min-h-12 flex-1 resize-none rounded-2xl bg-transparent px-4 py-3 text-base placeholder:text-muted-foreground sm:text-lg"
          />
          {busy ? (
            <Button type="button" variant="outline" size="lg" onClick={handleStop}>
              <Square aria-hidden="true" className="fill-current" />
              <span>
                Stop<span className="sr-only"> generating</span>
              </span>
            </Button>
          ) : (
            <Button type="submit" size="lg" disabled={!input.trim()}>
              <ArrowUp aria-hidden="true" />
              <span>Send</span>
            </Button>
          )}
        </form>
        <p className="mx-auto mt-2 max-w-3xl text-center text-xs text-muted-foreground">
          Replies are generated by Gemini and can be wrong. Check anything important
        </p>
      </div>
    </div>
  );
}
