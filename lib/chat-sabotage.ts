import { createUIMessageStreamResponse, type UIMessageChunk } from "ai";

/**
 * Deliberate failures for testing the chat's error handling on a preview, so a
 * reviewer can see each one without breaking the network by hand.
 * Trigger one by opening /chat?sabotage=<mode> and sending a message.
 *
 * Active everywhere, production included, so reviewers can see the failure
 * states on the live URL. It is harmless: a mode only makes the caller's own
 * request fail with canned output, never reaches the model and costs nothing.
 */

export const SABOTAGE_MODES = ["error", "rate-limit", "midstream", "drop", "bad-tool"] as const;
export type SabotageMode = (typeof SABOTAGE_MODES)[number];

export function parseSabotage(raw: unknown): SabotageMode | null {
  return SABOTAGE_MODES.find((m) => m === raw) ?? null;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A reply that starts normally, then fails: the hard case for the UI. */
function partialReply(ending: "error" | "drop"): Response {
  const id = "sabotage-text";
  const stream = new ReadableStream<UIMessageChunk>({
    async start(controller) {
      controller.enqueue({ type: "start" });
      controller.enqueue({ type: "text-start", id });
      for (const delta of ["Your sprint is moving along. ", "The review column has "]) {
        await wait(350);
        controller.enqueue({ type: "text-delta", id, delta });
      }
      await wait(350);
      if (ending === "drop") {
        controller.error(new Error("connection dropped"));
      } else {
        controller.enqueue({
          type: "error",
          errorText: "The model is overloaded right now. Try again in a moment.",
        });
        controller.close();
      }
    },
  });
  return createUIMessageStreamResponse({ stream });
}

/** A tool result whose shape does not match the contract. */
function badToolResult(): Response {
  const toolCallId = "sabotage-tool";
  const stream = new ReadableStream<UIMessageChunk>({
    async start(controller) {
      controller.enqueue({ type: "start" });
      controller.enqueue({ type: "tool-input-start", toolCallId, toolName: "sprintHealth" });
      await wait(500);
      controller.enqueue({
        type: "tool-input-available",
        toolCallId,
        toolName: "sprintHealth",
        input: {},
      });
      await wait(700);
      controller.enqueue({
        type: "tool-output-available",
        toolCallId,
        output: { unexpected: "shape" },
      });
      controller.close();
    },
  });
  return createUIMessageStreamResponse({ stream });
}

export function sabotageResponse(mode: SabotageMode): Response {
  switch (mode) {
    case "error":
      return Response.json({ error: "The assistant is unavailable right now." }, { status: 503 });
    case "rate-limit":
      return Response.json(
        { error: "Too many requests. Wait a few seconds and retry." },
        { status: 429 },
      );
    case "midstream":
      return partialReply("error");
    case "drop":
      return partialReply("drop");
    case "bad-tool":
      return badToolResult();
  }
}
