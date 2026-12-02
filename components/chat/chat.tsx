"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import Link from "next/link";
import { ArrowDown, ArrowUp, Square } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type SubmitEvent,
} from "react";

import { Markdown } from "@/components/chat/markdown";
import { SprintHealthCard } from "@/components/chat/sprint-health-card";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/wordmark";
import { textOfMessage as textOf } from "@/lib/chat-history";
import type { ChatMessage } from "@/lib/chat-tools";
import { buildCoachContext } from "@/lib/coach-context";
import { toIso } from "@/lib/dates";
import { getSprintwiseState, useSprintwise } from "@/lib/sprintwise";

// How close to the bottom still counts as "at the bottom", in px.
const PIN_THRESHOLD = 64;
const MAX_INPUT_CHARS = 4000;

const SUGGESTIONS = [
  { title: "Review my sprint", text: "How is my current sprint going?" },
  { title: "What's next", text: "What should I work on next?" },
  { title: "Run the retro", text: "Help me run a retro for this sprint" },
  { title: "Plan the next one", text: "Plan my next sprint from what is left" },
] as const;

// Created once: a stable transport keeps useChat from resetting between renders.
// The body is a function, so every message carries a fresh briefing on the user's
// sprints (unless they switched it off in Settings).
const transport = new DefaultChatTransport({
  api: "/api/chat",
  body: () => {
    const state = getSprintwiseState();
    if (!state?.settings.coachContext) return {};
    const today = toIso(new Date());
    return {
      context: buildCoachContext(state, today),
      // The same data, structured, for the tools to run over.
      snapshot: {
        today,
        activeSprintId: state.activeSprintId,
        sprints: state.sprints,
        tasks: state.tasks,
      },
    };
  },
});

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
    useChat<ChatMessage>({
      id,
      transport,
      messages: initialMessages as ChatMessage[],
    });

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
  const data = useSprintwise();
  const sharing = !!data?.settings.coachContext && data.sprints.length > 0;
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

  const toolPart = last?.parts.findLast((p) => p.type === "tool-sprintHealth");
  const toolState =
    toolPart?.type === "tool-sprintHealth" &&
    (toolPart.state === "input-streaming" || toolPart.state === "input-available")
      ? "running"
      : toolPart?.type === "tool-sprintHealth" && toolPart.state === "output-error"
        ? "failed"
        : null;

  let announcement = "";
  if (error) announcement = "Something went wrong.";
  else if (status === "submitted") announcement = "The assistant is thinking.";
  else if (busy && toolState === "running") announcement = "Checking your sprint.";
  else if (toolState === "failed") announcement = "The sprint check failed.";
  else if (status === "streaming") announcement = "The assistant is responding.";
  else if (stopped) announcement = "Generation stopped.";
  else if (last?.role === "assistant") announcement = "Response complete.";

  // Assistant bubbles are keyed by the message before them, so the "thinking"
  // placeholder and the real reply are the same DOM node: the indicator hands
  // off to the first token instead of being swapped for it.
  const items = messages.flatMap((message, i) => {
    if (message.role === "user") {
      return [
        <li key={message.id} className={`flex justify-end ${enter}`}>
          <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-base leading-relaxed break-words whitespace-pre-wrap text-primary-foreground">
            <span className="sr-only">You: </span>
            {textOf(message)}
          </p>
        </li>,
      ];
    }
    const text = textOf(message);
    const hasTool = message.parts.some((p) => p.type === "tool-sprintHealth");
    if (!text && !hasTool && !busy) return []; // stopped or failed before anything arrived
    return [
      <li
        key={`reply-${messages[i - 1]?.id}`}
        className={`flex items-start gap-3 ${enter}`}
      >
        <LogoMark variant="tile" className="mt-0.5 size-7" />
        <div className="flex min-w-0 max-w-[92%] flex-col gap-3 rounded-2xl rounded-tl-md border border-hairline bg-card px-4 py-3 text-base leading-relaxed shadow-sm">
          <span className="sr-only">Assistant: </span>
          {text || hasTool ? (
            message.parts.map((part, j) => {
              if (part.type === "text") {
                return part.text ? <Markdown key={j} text={part.text} /> : null;
              }
              if (part.type === "tool-sprintHealth") {
                return (
                  <SprintHealthCard
                    key={part.toolCallId}
                    part={part}
                    onRetry={busy ? undefined : () => regenerate()}
                  />
                );
              }
              return null;
            })
          ) : (
            <ThinkingDots />
          )}
        </div>
      </li>,
    ];
  });
  if (awaitingFirstToken && last?.role === "user") {
    items.push(
      <li key={`reply-${last.id}`} className="flex items-start gap-3">
        <LogoMark variant="tile" className="mt-0.5 size-7" />
        <div className="rounded-2xl rounded-tl-md border border-hairline bg-card px-4 py-3 shadow-sm">
          <span className="sr-only">The assistant is thinking</span>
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
          className="h-full overflow-y-auto overscroll-contain px-4 py-4 sm:px-6"
        >
          <div className="mx-auto flex min-h-full w-full max-w-5xl flex-col">
            {messages.length === 0 ? (
              <div className="my-auto flex flex-col items-center gap-5 py-4 text-center">
                <div className="flex flex-col items-center gap-2.5">
                  <LogoMark variant="tile" className="size-10" />
                  <h2 className="text-2xl">What are we planning?</h2>
                </div>
                <ul className="grid w-full gap-2 sm:grid-cols-2">
                  {SUGGESTIONS.map(({ title, text }) => (
                    <li key={title} className="flex">
                      <button
                        type="button"
                        onClick={() => send(text)}
                        className="flex w-full flex-col items-start gap-0.5 rounded-xl border border-border bg-card p-3 text-left shadow-sm transition-[translate,box-shadow,background-color] duration-200 hover:-translate-y-0.5 hover:bg-accent hover:shadow-md"
                      >
                        <span className="text-[0.9375rem] font-semibold">{title}</span>
                        <span className="text-sm text-muted-foreground">{text}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <ul className="flex flex-col gap-4">{items}</ul>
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

      <div className="px-4 pb-3 sm:px-6">
        <form
          onSubmit={handleSubmit}
          className="mx-auto flex w-full max-w-5xl items-end gap-2 rounded-2xl border border-border bg-card p-1.5 shadow-md transition-colors hover:border-foreground/50 focus-within:border-ring focus-within:outline focus-within:outline-2 focus-within:-outline-offset-1 focus-within:outline-ring"
        >
          <label htmlFor="chat-input" className="sr-only">
            Message to Sprintwise Assistant
          </label>
          <textarea
            id="chat-input"
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message the assistant"
            maxLength={MAX_INPUT_CHARS}
            enterKeyHint="send"
            className="field-sizing-content max-h-48 min-h-10 flex-1 resize-none rounded-xl bg-transparent px-3 py-2 text-sm placeholder:text-sm placeholder:text-muted-foreground focus-visible:outline-none sm:text-base sm:placeholder:text-base"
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
        <p className="mx-auto mt-1.5 max-w-5xl text-center text-xs text-muted-foreground">
          {sharing ? (
            <>
              Using your sprint data.{" "}
              <Link href="/settings" className="underline underline-offset-2">
                Change
              </Link>
            </>
          ) : (
            <>
              Sprint data is off.{" "}
              <Link href="/settings" className="underline underline-offset-2">
                Turn on
              </Link>
            </>
          )}
          {" · "}Our AI can make mistakes.
        </p>
      </div>
    </div>
  );
}
