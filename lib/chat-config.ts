import type { AnthropicLanguageModelOptions } from "@ai-sdk/anthropic";

/**
 * Single home for everything that shapes the assistant: which model runs,
 * how hard it thinks, what it is told to be, and how much input we accept.
 * The route handler (app/api/chat/route.ts) reads from here and nowhere else,
 * so swapping a model or tuning a prompt never touches transport code.
 */

/** Anthropic model id. Change it here and nowhere else. */
export const CHAT_MODEL = "claude-opus-5-5";

/**
 * Opus 5.5 always runs adaptive thinking; `effort` is the only dial.
 * "low" keeps time-to-first-token short, which matters for a chat UI.
 * Raise to "medium" or "high" for harder questions at the cost of latency.
 */
export const CHAT_PROVIDER_OPTIONS = {
  anthropic: { effort: "low" } satisfies AnthropicLanguageModelOptions,
};

/** Hard ceiling on one reply. Bounds cost on a public deployment. */
export const CHAT_MAX_OUTPUT_TOKENS = 1024;

/**
 * Input limits, enforced server-side (never trust the client).
 * They stop a single request from replaying an unbounded history.
 */
export const CHAT_MAX_MESSAGES = 40;
export const CHAT_MAX_INPUT_CHARS = 4000;

/**
 * System prompt. Keep it short and stable: one place to edit the persona.
 * Replies render as simple markdown (paragraphs, lists, **bold**, `code`,
 * fenced code blocks), so the prompt tells the model to stay within that.
 */
export const CHAT_SYSTEM_PROMPT = `You are Sprintwise Coach, a concise assistant inside a personal app for planning and tracking work sprints.

Help the user scope sprints, break work into tasks, estimate effort, run retrospectives and unblock themselves. Ask one short clarifying question when a request is ambiguous. Prefer concrete, actionable answers over general advice.

Formatting: short paragraphs, plain "-" bullet lists, **bold** for key terms, and fenced code blocks only for code. Do not use tables, headings or HTML.

If asked about something unrelated to work, planning or productivity, answer briefly and steer back to the user's sprint.`;
