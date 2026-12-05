import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createUIMessageStreamResponse, type UIMessageChunk } from "ai";
import { afterEach, expect, it, vi } from "vitest";

import { Chat } from "@/components/chat/chat";
import { getSprintwiseState } from "@/lib/sprintwise";

afterEach(() => vi.unstubAllGlobals());

const stream = (chunks: UIMessageChunk[]) =>
  createUIMessageStreamResponse({
    stream: new ReadableStream<UIMessageChunk>({
      start(c) {
        chunks.forEach((chunk) => c.enqueue(chunk));
        c.close();
      },
    }),
  });

it("runs a board tool in the browser, then sends the result back for the answer", async () => {
  const bodies: { messages: { role: string; parts: { type: string; state?: string }[] }[] }[] = [];
  vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
    bodies.push(JSON.parse(String(init.body)));
    if (bodies.length === 1) {
      return stream([
        { type: "start" },
        { type: "start-step" },
        { type: "tool-input-available", toolCallId: "c1", toolName: "addTask", input: { title: "Ship it", column: "review" } },
        { type: "finish-step" },
        { type: "finish" },
      ]);
    }
    return stream([
      { type: "start" },
      { type: "start-step" },
      { type: "text-start", id: "t" },
      { type: "text-delta", id: "t", delta: "Added it to Review." },
      { type: "text-end", id: "t" },
      { type: "finish-step" },
      { type: "finish" },
    ]);
  });

  const user = userEvent.setup();
  render(<Chat id="board-tools" initialMessages={[]} onPersist={() => {}} />);
  await user.type(screen.getByLabelText(/message to sprintwise/i), "add Ship it to review");
  await user.click(screen.getByRole("button", { name: /send/i }));

  expect(await screen.findByText("Added it to Review.")).toBeInTheDocument();
  expect(screen.getByText(/Added “Ship it”/)).toBeInTheDocument();
  const task = getSprintwiseState()!.tasks.find((t) => t.title === "Ship it");
  expect(task?.status).toBe("review");

  // The second request is the follow-up: it ends on the assistant message with the tool's result.
  await waitFor(() => expect(bodies).toHaveLength(2));
  const last = bodies[1].messages.at(-1)!;
  expect(last.role).toBe("assistant");
  expect(last.parts.find((p) => p.type === "tool-addTask")?.state).toBe("output-available");
});
