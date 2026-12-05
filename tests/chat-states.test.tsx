import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { UIMessage } from "ai";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Chat } from "@/components/chat/chat";
import { computeSprintHealth } from "@/lib/sprint-health";

import { mockChatRoute } from "./helpers/mock-chat-route";

const composer = () => screen.getByLabelText(/message to sprintwise/i);
const liveRegion = () => screen.getAllByRole("status")[0];

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function renderChat(initialMessages: UIMessage[] = []) {
  const onPersist = vi.fn();
  render(<Chat id="t" initialMessages={initialMessages} onPersist={onPersist} />);
  return { user: userEvent.setup(), onPersist };
}

async function ask(user: ReturnType<typeof userEvent.setup>, text: string) {
  await user.type(composer(), text);
  await user.click(screen.getByRole("button", { name: /send/i }));
}

const health = computeSprintHealth({
  today: "2026-03-04",
  activeSprintId: "s1",
  sprints: [{ id: "s1", name: "Launch", goal: "", start: "2026-03-02", days: 5 }],
  tasks: [
    { id: "a", sprintId: "s1", title: "Write copy", status: "done" },
    { id: "b", sprintId: "s1", title: "Review spacing", status: "review" },
  ],
});

describe("the message renderer", () => {
  const tool = (state: string, extra: object) =>
    ({ type: "tool-sprintHealth", toolCallId: `call-${state}`, state, input: {}, ...extra }) as UIMessage["parts"][number];

  it("renders every part type in a restored conversation", () => {
    renderChat([
      { id: "u1", role: "user", parts: [{ type: "text", text: "How is my sprint?" }] },
      {
        id: "a1",
        role: "assistant",
        parts: [
          { type: "text", text: "Here is **the check**:\n\n- one\n- two" },
          tool("output-available", { output: health }),
          tool("output-error", { errorText: "Sprint data is turned off." }),
          tool("input-available", { input: { sprint: "Launch" } }),
        ],
      },
    ]);

    const log = screen.getByRole("log", { name: "Conversation" });
    expect(within(log).getByText("How is my sprint?")).toBeInTheDocument();
    expect(within(log).getByText("the check").tagName).toBe("STRONG");
    expect(within(log).getAllByRole("listitem").some((li) => li.textContent === "two")).toBe(true);

    expect(within(log).getByRole("group", { name: "Sprint health: Launch" })).toBeInTheDocument();
    expect(within(log).getByRole("alert")).toHaveTextContent("Sprint data is turned off.");
    expect(within(log).getByText("Checking sprint health")).toBeInTheDocument();
  });

  it("labels who said what for screen readers", () => {
    renderChat([
      { id: "u1", role: "user", parts: [{ type: "text", text: "Hi" }] },
      { id: "a1", role: "assistant", parts: [{ type: "text", text: "Hello" }] },
    ]);
    expect(screen.getByText("You:")).toBeInTheDocument();
    expect(screen.getByText("Assistant:")).toBeInTheDocument();
  });

  it("skips an assistant message that never produced anything", () => {
    renderChat([
      { id: "u1", role: "user", parts: [{ type: "text", text: "Hi" }] },
      { id: "a1", role: "assistant", parts: [{ type: "text", text: "" }] },
    ]);
    expect(screen.queryByText("Assistant:")).not.toBeInTheDocument();
  });
});

describe("the empty state", () => {
  it("offers suggestions, and one click sends it", async () => {
    const route = mockChatRoute();
    const { user } = renderChat();
    expect(screen.getByRole("heading", { name: "What are we planning?" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /review my sprint/i }));
    expect(await screen.findByText("How is my current sprint going?")).toBeInTheDocument();
    expect(route.requests).toHaveLength(1);
  });

  it("keeps Send disabled until there is something to send", async () => {
    mockChatRoute();
    const { user } = renderChat();
    const send = screen.getByRole("button", { name: /send/i });
    expect(send).toBeDisabled();
    await user.type(composer(), "   ");
    expect(send).toBeDisabled();
    await user.type(composer(), "hello");
    expect(send).toBeEnabled();
  });
});

describe("pending, streaming and done", () => {
  it("walks one reply from pending to streaming to complete", async () => {
    const route = mockChatRoute();
    const { user, onPersist } = renderChat();
    await ask(user, "How is my sprint?");

    // Pending: sent, nothing back yet.
    expect(await screen.findByText("The assistant is thinking")).toBeInTheDocument();
    expect(screen.getByRole("log")).toHaveAttribute("aria-busy", "true");
    expect(liveRegion()).toHaveTextContent("The assistant is thinking.");
    expect(screen.getByRole("button", { name: /^stop/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^send/i })).not.toBeInTheDocument();
    expect(composer()).toHaveValue("");

    // Streaming: the first words land and keep growing.
    route.start();
    route.say("Your sprint ");
    expect(await screen.findByText(/Your sprint/)).toBeInTheDocument();
    expect(liveRegion()).toHaveTextContent("The assistant is responding.");
    route.more("is on track.");
    expect(await screen.findByText("Your sprint is on track.")).toBeInTheDocument();
    expect(onPersist).not.toHaveBeenCalled(); // never saves a half-streamed message

    // Done: the controls come back and the turn is saved.
    route.finish();
    expect(await screen.findByRole("button", { name: /send/i })).toBeInTheDocument();
    expect(screen.getByRole("log")).toHaveAttribute("aria-busy", "false");
    expect(liveRegion()).toHaveTextContent("Response complete.");
    // Saving happens in an effect after the controls return, so wait for it.
    await waitFor(() => expect(onPersist).toHaveBeenCalled());
    expect(onPersist.mock.lastCall![0]).toHaveLength(2);
  });

  it("sends the question to the route and ignores a second send while busy", async () => {
    const route = mockChatRoute();
    const { user } = renderChat();
    await ask(user, "Plan next sprint");
    await screen.findByText("The assistant is thinking");
    await user.type(composer(), "second{Enter}");
    expect(route.requests).toHaveLength(1);
  });

  it("stops a reply and keeps what had arrived", async () => {
    const route = mockChatRoute();
    const { user } = renderChat();
    await ask(user, "Tell me more");
    route.start();
    route.say("Partial answer");
    await screen.findByText("Partial answer");

    await user.click(screen.getByRole("button", { name: /^stop/i }));
    expect(await screen.findByText(/Stopped\. Edit your question/)).toBeInTheDocument();
    expect(screen.getByText("Partial answer")).toBeInTheDocument();
    expect(liveRegion()).toHaveTextContent("Generation stopped.");
    expect(composer()).toHaveFocus();
  });

  it("says so when a reply takes longer than ten seconds", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mockChatRoute();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Chat id="t" initialMessages={[]} onPersist={() => {}} />);
    await ask(user, "Anything?");
    await screen.findByText("The assistant is thinking");
    expect(screen.queryByText(/taking longer than usual/)).not.toBeInTheDocument();

    await vi.advanceTimersByTimeAsync(10_500);
    expect(await screen.findAllByText(/taking longer than usual/)).not.toHaveLength(0);
  });

  it("shows a stream error as an alert while keeping the composer usable", async () => {
    const route = mockChatRoute();
    const { user } = renderChat();
    await ask(user, "Hello");
    route.start();
    route.fail("Too many requests. Wait a few seconds and retry.");
    expect(await screen.findByRole("alert")).toHaveTextContent(/too many requests|wait/i);
    expect(composer()).toBeEnabled();
  });
});
