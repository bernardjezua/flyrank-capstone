import { createUIMessageStreamResponse, type UIMessageChunk } from "ai";
import { vi } from "vitest";

/**
 * A stand-in for POST /api/chat. Tests never reach the real route or the model:
 * they replace `fetch` with this and decide, chunk by chunk, what "the AI" says.
 */
export function mockChatRoute() {
  let controller!: ReadableStreamDefaultController<UIMessageChunk>;
  const requests: unknown[] = [];

  vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
    requests.push(JSON.parse(String(init.body)));
    const stream = new ReadableStream<UIMessageChunk>({
      start(c) {
        controller = c;
      },
    });
    return createUIMessageStreamResponse({ stream });
  });

  return {
    /** Every request body the UI sent, in order. */
    requests,
    start: () => controller.enqueue({ type: "start" }),
    /** Opens a text part and streams its first piece. */
    say(delta: string, id = "t1") {
      controller.enqueue({ type: "text-start", id });
      controller.enqueue({ type: "text-delta", id, delta });
    },
    more: (delta: string, id = "t1") => controller.enqueue({ type: "text-delta", id, delta }),
    finish(id = "t1") {
      controller.enqueue({ type: "text-end", id });
      controller.enqueue({ type: "finish" });
      controller.close();
    },
    fail(errorText: string) {
      controller.enqueue({ type: "error", errorText });
      controller.close();
    },
  };
}
