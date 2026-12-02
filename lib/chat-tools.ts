import { tool, type InferUITools, type UIDataTypes, type UIMessage } from "ai";
import { z } from "zod";

import {
  computeSprintHealth,
  SprintHealthError,
  type SprintHealth,
  type SprintSnapshot,
} from "@/lib/sprint-health";

/**
 * Server-side tools the assistant can call. The route builds them per request
 * (createChatTools) because they run over the sprint snapshot that request
 * carried: the data lives in the user's browser, not on the server.
 *
 * The client imports only the *type* of this module, which is what makes the
 * tool parts in a message fully typed.
 */

export const sprintHealthInput = z.object({
  sprint: z
    .string()
    .optional()
    .describe(
      "Name of the sprint to check, as the user said it. Leave it out for the current, active or this sprint, or when the user says my sprint; it is only for a sprint the user names.",
    ),
});

export function createChatTools(snapshot: SprintSnapshot | null) {
  return {
    sprintHealth: tool({
      description:
        "Score how a sprint is going: share of tasks per column, pace against the calendar, and what is still open. Call it whenever the user asks how a sprint is going, whether they are on track, or for a status check. Do not repeat the numbers in your reply; the user already sees them in a card.",
      inputSchema: sprintHealthInput,
      execute: async ({ sprint }): Promise<SprintHealth> => {
        if (!snapshot) {
          throw new SprintHealthError(
            "Sprint data is turned off. Turn it on in Settings so the assistant can read your sprints.",
          );
        }
        return computeSprintHealth(snapshot, sprint);
      },
    }),
  };
}

export type ChatTools = ReturnType<typeof createChatTools>;

/** Tool failures we wrote for the user are shown as written; anything else is masked. */
export function userFacingToolError(error: unknown): string | null {
  for (let e: unknown = error, depth = 0; e && depth < 4; depth++) {
    if (e instanceof SprintHealthError) return e.message;
    e = e instanceof Error ? e.cause : undefined;
  }
  return null;
}

/** A chat message whose tool parts are typed by the tools above. */
export type ChatMessage = UIMessage<never, UIDataTypes, InferUITools<ChatTools>>;

/** The one tool part type the UI renders as a card. */
export type SprintHealthPart = Extract<ChatMessage["parts"][number], { type: "tool-sprintHealth" }>;
