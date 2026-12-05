import { google } from "@ai-sdk/google";
import {
  APICallError,
  convertToModelMessages,
  createUIMessageStreamResponse,
  isStepCount,
  safeValidateUIMessages,
  streamText,
  toUIMessageStream,
} from "ai";

import {
  CHAT_MAX_INPUT_CHARS,
  CHAT_MAX_MESSAGES,
  CHAT_MAX_OUTPUT_TOKENS,
  CHAT_MODEL,
  CHAT_PROVIDER_OPTIONS,
  CHAT_SYSTEM_PROMPT,
} from "@/lib/chat-config";
import { createChatTools, userFacingToolError } from "@/lib/chat-tools";
import { parseSabotage, sabotageResponse } from "@/lib/chat-sabotage";
import { sanitizeCoachContext } from "@/lib/coach-context";
import { getServerEnv } from "@/lib/env";
import { checkRateLimit, clientId } from "@/lib/rate-limit";
import { isAuthEnabled } from "@/lib/supabase/env";
import { getServerUser } from "@/lib/supabase/server";
import { consumeTrial } from "@/lib/trial-server";
import { snapshotSchema } from "@/lib/sprint-health";

// Seconds. Long enough for a full reply, short enough to cap runaway cost.
export const maxDuration = 60;

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Request body must be JSON.", 400);
  }

  // Test-only failures, for showing the error states on any deployment: see lib/chat-sabotage.ts.
  const sabotage =
    typeof body === "object" && body !== null && "sabotage" in body
      ? parseSabotage(body.sabotage)
      : null;
  if (sabotage) return sabotageResponse(sabotage);

  // The key is read on the server only. It never reaches the client bundle.
  if (!getServerEnv().GOOGLE_GENERATIVE_AI_API_KEY) {
    return jsonError("The chat is not configured on this deployment.", 503);
  }

  // Cheap checks before any parsing or model work. Counts only real model calls.
  const limit = checkRateLimit(clientId(req));
  if (!limit.ok) {
    return Response.json(
      {
        error:
          limit.scope === "daily"
            ? "The assistant has reached its daily limit. Try again tomorrow."
            : "Too many requests. Wait a moment and retry.",
      },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  // Validate everything that crosses the boundary: shape first, then limits.
  const rawMessages =
    typeof body === "object" && body !== null && "messages" in body
      ? body.messages
      : undefined;
  const validated = await safeValidateUIMessages({ messages: rawMessages });
  if (!validated.success || validated.data.length === 0) {
    return jsonError("Invalid messages.", 400);
  }
  const messages = validated.data;

  // Optional briefing about the user's sprints. Validated and size-capped like any input.
  const context =
    typeof body === "object" && body !== null && "context" in body
      ? sanitizeCoachContext(body.context)
      : null;

  // Structured copy of the same data, for the tools to run over. Invalid or
  // missing means "no data": the tool then says so instead of guessing.
  const snapshot = snapshotSchema.safeParse(
    typeof body === "object" && body !== null && "snapshot" in body
      ? body.snapshot
      : undefined,
  );

  if (!snapshot.success && typeof body === "object" && body !== null && "snapshot" in body) {
    console.warn("[api/chat] snapshot rejected:", snapshot.error.issues.slice(0, 3));
  }

  if (messages.length > CHAT_MAX_MESSAGES) {
    return jsonError("This conversation is too long. Start a new chat.", 413);
  }
  const last = messages[messages.length - 1];
  const lastChars = last.parts.reduce(
    (n, p) => n + (p.type === "text" ? p.text.length : 0),
    0,
  );
  // Either the user just wrote, or the browser finished a board tool (add, rename, move,
  // delete) and is handing the result back so the assistant can answer.
  const followUp = last.role === "assistant" && last.parts.some((p) => p.type.startsWith("tool-"));
  if ((last.role !== "user" && !followUp) || lastChars > CHAT_MAX_INPUT_CHARS) {
    return jsonError("Message is empty or too long.", 400);
  }

  // Members chat freely (still rate limited). Visitors get a small free trial,
  // counted on the server so clearing storage or calling the API directly does not help.
  // A tool follow-up is the same turn, so it does not cost a free message.
  if (!followUp && isAuthEnabled() && !(await getServerUser())) {
    const trial = await consumeTrial(req);
    if (!trial.ok) {
      return trial.reason === "exhausted"
        ? Response.json(
            { error: "Your free trial is over. Sign in to keep chatting.", code: "trial_exhausted" },
            { status: 401 },
          )
        : jsonError("The assistant is unavailable right now. Try again in a moment.", 503);
    }
  }


  const result = streamText({
    model: google(CHAT_MODEL),
    instructions: context
      ? `${CHAT_SYSTEM_PROMPT}\n\n<sprintwise-data>\n${context}\n</sprintwise-data>`
      : CHAT_SYSTEM_PROMPT,
    messages: await convertToModelMessages(messages, { ignoreIncompleteToolCalls: true }),
    tools: createChatTools(snapshot.success ? snapshot.data : null),
    // One step to call the tool, one to answer from its result.
    stopWhen: isStepCount(3),
    maxOutputTokens: CHAT_MAX_OUTPUT_TOKENS,
    providerOptions: CHAT_PROVIDER_OPTIONS,
    // Client pressed Stop (or left): abort the upstream call so we stop paying
    // for tokens nobody will read.
    abortSignal: req.signal,
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      // Details go to the server log only, never to the browser.
      onError: (error) => {
        // Our own tool failures are written for the user; everything else is masked.
        const friendly = userFacingToolError(error);
        if (friendly) return friendly;
        console.error("[api/chat] stream error:", error);
        if (APICallError.isInstance(error)) {
          if (error.statusCode === 429) return "Too many requests. Wait a few seconds and retry.";
          if (error.statusCode === 503 || error.statusCode === 529) {
            return "The model is overloaded right now. Try again in a moment.";
          }
        }
        return "Something went wrong. Please try again.";
      },
    }),
  });
}
