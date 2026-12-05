import { tool, type InferUITools, type UIDataTypes, type UIMessage } from "ai";
import { z } from "zod";

import { STATUSES } from "@/lib/sprint-data";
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

const sprintName = z
  .string()
  .optional()
  .describe("Only for a sprint the user names. Leave it out for the sprint on their board.");
const column = z.enum(STATUSES).describe("Board column: backlog, todo, progress, review or done.");
const taskName = z.string().min(1).describe("The task, as the user said it or as it appears on the board.");

/** What a board tool reports back; the browser fills it in after making the change. */
export const taskChangeSchema = z.object({
  action: z.enum(["added", "renamed", "moved", "deleted"]),
  title: z.string(),
  column: z.enum(STATUSES).nullable(),
  sprint: z.string(),
  previousTitle: z.string().optional(),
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

    // The board tools have no execute: the data lives in the browser, so the client runs
    // them (components/chat/chat.tsx, lib/task-tools.ts) and sends the result back.
    addTask: tool({
      description:
        "Add a task to the board. Use it when the user asks to add, create or log a task. Defaults to the To do column.",
      inputSchema: z.object({ title: z.string().min(1).max(120), column: column.optional(), sprint: sprintName }),
      outputSchema: taskChangeSchema,
    }),
    renameTask: tool({
      description: "Rename a task. Use it when the user asks to rename, retitle or edit a task.",
      inputSchema: z.object({ task: taskName, title: z.string().min(1).max(120).describe("The new title."), sprint: sprintName }),
      outputSchema: taskChangeSchema,
    }),
    moveTask: tool({
      description:
        "Move a task to another column, for example to mark it in progress or done. Use it when the user asks to move, start, finish or complete a task.",
      inputSchema: z.object({ task: taskName, column, sprint: sprintName }),
      outputSchema: taskChangeSchema,
    }),
    deleteTask: tool({
      description: "Delete a task from the board. Only when the user clearly asks to delete or remove it.",
      inputSchema: z.object({ task: taskName, sprint: sprintName }),
      outputSchema: taskChangeSchema,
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

/** A board tool part: the browser runs these and the UI shows a small card. */
export type TaskToolPart = Extract<
  ChatMessage["parts"][number],
  { type: "tool-addTask" | "tool-renameTask" | "tool-moveTask" | "tool-deleteTask" }
>;

/** The sprint health tool part, rendered as a card. */
export type SprintHealthPart = Extract<ChatMessage["parts"][number], { type: "tool-sprintHealth" }>;
