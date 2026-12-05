"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithToolCalls, type UIMessage } from "ai";
import Link from "next/link";
import { ArrowDown, ArrowUp, Square } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type SubmitEvent,
} from "react";

import { ChatErrorNotice } from "@/components/chat/chat-error-notice";
import { Markdown } from "@/components/chat/markdown";
import { SprintHealthCard } from "@/components/chat/sprint-health-card";
import { ToolBoundary } from "@/components/chat/tool-boundary";
import { TaskChangeCard } from "@/components/chat/task-change-card";
import { TrialGate, TrialModal } from "@/components/chat/trial-gate";
import { useTrial } from "@/components/chat/use-trial";
import { StatefulButton } from "@/components/ui/stateful-button";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/wordmark";
import { getAssistantName } from "@/lib/assistant-profile";
import { textOfMessage as textOf } from "@/lib/chat-history";
import type { ChatMessage, TaskToolPart } from "@/lib/chat-tools";
import { describeChatError, isTrialOver } from "@/lib/chat-errors";
import { buildCoachContext } from "@/lib/coach-context";
import { toIso } from "@/lib/dates";
import { actions, getSprintwiseState, useSprintwise } from "@/lib/sprintwise";
import { isTaskTool, runTaskTool, TaskToolError, type TaskToolInput } from "@/lib/task-tools";

// How close to the bottom still counts as "at the bottom", in px.
const PIN_THRESHOLD = 64;
const MAX_INPUT_CHARS = 4000;
const SLOW_MS = 10_000;
const MAX_FOLLOW_UPS = 5;
const SNAPSHOT_MAX_SPRINTS = 50;
const SNAPSHOT_MAX_TASKS = 500;

function hasContent(message: ChatMessage): boolean {
  return message.parts.some((p) => (p.type === "text" && p.text.length > 0) || p.type.startsWith("tool-"));
}

function useOnline(): boolean {
  return useSyncExternalStore(
    (notify) => {
      window.addEventListener("online", notify);
      window.addEventListener("offline", notify);
      return () => {
        window.removeEventListener("online", notify);
        window.removeEventListener("offline", notify);
      };
    },
    () => navigator.onLine,
    () => true,
  );
}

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
    // /chat?sabotage=<mode> asks the route to fail on purpose .
    const sabotage = new URLSearchParams(window.location.search).get("sabotage");
    const extra = sabotage ? { sabotage } : {};
    const state = getSprintwiseState();
    if (!state?.settings.coachContext) return extra;
    const today = toIso(new Date());
    return {
      ...extra,
      context: buildCoachContext(state, today, getAssistantName()),
      // The same data, structured, for the tools to run over.
      snapshot: {
        today,
        activeSprintId: state.activeSprintId,
        // The server caps both lists; send the newest sprints and a bounded task list so a
        // large account is trimmed instead of having the whole snapshot refused.
        sprints: state.sprints.slice(-SNAPSHOT_MAX_SPRINTS),
        tasks: state.tasks.slice(-SNAPSHOT_MAX_TASKS),
      },
    };
  },
});

function isTaskToolPart(part: ChatMessage["parts"][number]): part is TaskToolPart {
  return part.type.startsWith("tool-") && isTaskTool(part.type.slice("tool-".length));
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
  // Automatic follow-ups after a board tool, counted per question (see sendAutomaticallyWhen).
  const followUpsRef = useRef(0);
  const { messages, sendMessage, status, stop, error, regenerate, clearError, addToolOutput } =
    useChat<ChatMessage>({
      id,
      transport,
      messages: initialMessages as ChatMessage[],
      // The board tools run here, on the user's data (their browser or their account), then the
      // result goes back to the assistant so it can answer.
      onToolCall: ({ toolCall }) => {
        if (toolCall.dynamic || !isTaskTool(toolCall.toolName)) return;
        const report = addToolOutput as (result: Record<string, unknown>) => void;
        const call = { tool: toolCall.toolName, toolCallId: toolCall.toolCallId };
        try {
          const state = getSprintwiseState();
          if (!state) throw new TaskToolError("Your sprints are still loading. Try again in a moment.");
          if (!state.settings.coachContext) {
            throw new TaskToolError("Sprint data is turned off. Turn it on in Settings so the assistant can change your board.");
          }
          report({ ...call, output: runTaskTool(state, toolCall.toolName, toolCall.input as TaskToolInput, actions) });
        } catch (error) {
          report({
            ...call,
            state: "output-error",
            errorText: error instanceof TaskToolError ? error.message : "Something went wrong changing the board.",
          });
        }
      },
      // After a board tool has run, hand its result back so the assistant can answer. Only for
      // board tools (a reply that ends on another tool is not asked again), and never more than
      // MAX_FOLLOW_UPS times per question, so a confused model cannot loop.
      sendAutomaticallyWhen: ({ messages }) => {
        const message = messages.at(-1);
        if (message?.role !== "assistant" || !lastAssistantMessageIsCompleteWithToolCalls({ messages })) return false;
        const lastStep = message.parts.slice(message.parts.findLastIndex((p) => p.type === "step-start") + 1);
        if (!lastStep.some(isTaskToolPart) || followUpsRef.current >= MAX_FOLLOW_UPS) return false;
        followUpsRef.current += 1;
        return true;
      },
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
  const online = useOnline();

  // Visitors get a few free messages, counted by the server. When they run out the
  // composer is replaced by a sign-in prompt, and a modal says so once.
  const trial = useTrial(busy);
  const [modalDismissed, setModalDismissed] = useState(false);
  const trialOver =
    (trial?.enabled === true && !trial.signedIn && trial.remaining <= 0) ||
    (!!error && isTrialOver(error));
  const retryingRef = useRef(false);
  const [slowKey, setSlowKey] = useState("");
  const data = useSprintwise();
  const sharing = !!data?.settings.coachContext && data.sprints.length > 0;
  // Members' sprints arrive from their account after a refresh. Sending before then would
  // go out with no data at all, and the assistant would wrongly say it is turned off.
  const loadingData = data === null;
  const last = messages.at(-1);

  // "Slow" means ten seconds with nothing new on screen. The key changes with every
  // chunk, so progress resets the clock without any state being set in an effect.
  const progressKey = last ? `${last.id}:${textOf(last).length}:${last.parts.length}` : "";
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => setSlowKey(progressKey), SLOW_MS);
    return () => clearTimeout(timer);
  }, [busy, progressKey]);
  const slow = busy && slowKey === progressKey;

  const lastUserText = textOf(messages.findLast((m) => m.role === "user") ?? { id: "", role: "user", parts: [] });

  // One retry at a time: a second click while the first is in flight does nothing.
  function handleRetry() {
    if (retryingRef.current || busy) return;
    retryingRef.current = true;
    followUpsRef.current = 0;
    setStopped(false);
    pinnedRef.current = true;
    setShowJump(false);
    Promise.resolve(regenerate()).finally(() => {
      retryingRef.current = false;
    });
  }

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
    if (!trimmed || busy || trialOver || loadingData) return;
    interactedRef.current = true;
    followUpsRef.current = 0;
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
  const changingBoard = !!last?.parts.some(
    (p) => isTaskToolPart(p) && (p.state === "input-streaming" || p.state === "input-available"),
  );

  let announcement = "";
  if (trialOver) announcement = "Your free messages are used up. Sign in to continue.";
  else if (error) announcement = describeChatError(error, { online, partial: false }).title;
  else if (slow) announcement = "Still working. This is taking longer than usual.";
  else if (status === "submitted") announcement = "The assistant is thinking.";
  else if (busy && toolState === "running") announcement = "Checking your sprint.";
  else if (busy && changingBoard) announcement = "Updating your board.";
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
    const hasTool = message.parts.some((p) => p.type.startsWith("tool-"));
    if (!text && !hasTool && !busy) return []; // stopped or failed before anything arrived
    return [
      <li
        key={`reply-${messages[i - 1]?.id}`}
        className={`flex items-start gap-3 ${enter}`}
      >
        <LogoMark className="mt-0.5 size-7" />
        <div className="flex min-w-0 max-w-[92%] flex-col gap-3 rounded-2xl rounded-tl-md border border-hairline bg-card px-4 py-3 text-base leading-relaxed shadow-sm">
          <span className="sr-only">Assistant: </span>
          {text || hasTool ? (
            message.parts.map((part, j) => {
              if (part.type === "text") {
                return part.text ? <Markdown key={j} text={part.text} /> : null;
              }
              if (part.type === "tool-sprintHealth") {
                return (
                  <ToolBoundary key={part.toolCallId}>
                    <SprintHealthCard
                      part={part}
                      onRetry={busy ? undefined : handleRetry}
                    />
                  </ToolBoundary>
                );
              }
              if (isTaskToolPart(part)) {
                return (
                  <ToolBoundary key={part.toolCallId}>
                    <TaskChangeCard part={part} />
                  </ToolBoundary>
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
        <LogoMark className="mt-0.5 size-7" />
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
                  <LogoMark className="size-10" />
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
                {data && data.sprints.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    You have no sprints yet, so the assistant has nothing to look at.{" "}
                    <Link href="/sprints/new" className="font-semibold text-foreground underline underline-offset-2">
                      Create your first sprint
                    </Link>
                  </p>
                )}
              </div>
            ) : (
              <ul className="flex flex-col gap-4">{items}</ul>
            )}

            {stopped && !busy && (
              <p className="mt-4 text-sm text-muted-foreground">
                Stopped. Edit your question or send a new one
              </p>
            )}
            {error && !isTrialOver(error) && (
              <ChatErrorNotice
                info={describeChatError(error, { online, partial: !!last && last.role === "assistant" && hasContent(last) })}
                retrying={busy}
                retryingMessage={lastUserText}
                onRetry={handleRetry}
              />
            )}
            {slow && !error && (
              <p role="status" className="mt-4 text-sm text-muted-foreground">
                Still working. This is taking longer than usual. You can stop and try again.
              </p>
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

      <TrialModal
        open={trialOver && messages.length > 0 && !modalDismissed}
        onOpenChange={(open) => !open && setModalDismissed(true)}
      />

      <div className="px-4 pb-3 sm:px-6">
        {trialOver ? (
          <TrialGate />
        ) : (
        <form
          onSubmit={handleSubmit}
          className="mx-auto flex w-full max-w-5xl items-end gap-2 rounded-2xl border border-border bg-card p-1.5 shadow-md transition-colors hover:border-foreground/50"
        >
          <label htmlFor="chat-input" className="sr-only">
            Message to Sprintwise Assistant
          </label>
          <textarea
            id="chat-input"
            data-slot="composer-input"
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message the assistant"
            maxLength={MAX_INPUT_CHARS}
            enterKeyHint="send"
            className="field-sizing-content max-h-48 min-h-10 flex-1 resize-none rounded-xl bg-transparent px-3 py-2 text-base placeholder:text-muted-foreground focus-visible:outline-none"
          />
          {busy ? (
            <Button type="button" variant="outline" onClick={handleStop}>
              <Square aria-hidden="true" className="fill-current" />
              <span>
                Stop<span className="sr-only"> generating</span>
              </span>
            </Button>
          ) : (
            <StatefulButton
              type="submit"
              disabled={!input.trim() || !online || loadingData}
              icon={<ArrowUp aria-hidden="true" />}
              labels={{
                idle: online ? "Send" : "Offline",
                loading: "Sending…",
                success: "Sent",
                error: "Retry",
              }}
            />
          )}
        </form>
        )}
        <p className="mx-auto mt-1.5 max-w-5xl text-center text-xs text-muted-foreground">
          {trial?.enabled && !trial.signedIn && trial.remaining > 0 && (
            <>
              <strong className="font-semibold text-foreground">
                {trial.remaining} of {trial.limit} free messages left.
              </strong>{" "}
              <Link href="/login?next=/chat" className="underline underline-offset-2">
                Sign in
              </Link>{" "}
              for unlimited chat. ·{" "}
            </>
          )}
          {loadingData ? (
            <>Loading your sprints…</>
          ) : sharing ? (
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
