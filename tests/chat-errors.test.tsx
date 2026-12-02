import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/chat/route";
import { Chat } from "@/components/chat/chat";
import { describeChatError } from "@/lib/chat-errors";

const info = (message: string, opts = { online: true, partial: false }) =>
  describeChatError(new Error(message), opts);

describe("describeChatError", () => {
  it("reads the route's JSON error body", () => {
    expect(info('{"error":"Too many requests. Wait a few seconds and retry."}').kind).toBe("rate-limit");
    expect(info('{"error":"The chat is not configured on this deployment."}').kind).toBe("unavailable");
  });

  it("recognises a dead connection and a dropped stream", () => {
    expect(info("Failed to fetch").kind).toBe("offline");
    expect(info("anything", { online: false, partial: false }).kind).toBe("offline");
    expect(info("network error").kind).toBe("interrupted");
  });

  it("says when a reply was cut off, and never leaks unknown messages", () => {
    const cut = info("The model is overloaded right now.", { online: true, partial: true });
    expect(cut.detail).toMatch(/cut off/);
    const unknown = info("secret stack trace at db.ts:12");
    expect(unknown.kind).toBe("generic");
    expect(JSON.stringify(unknown)).not.toMatch(/secret/);
  });
});

describe("sabotage on the route", () => {
  const call = (sabotage: string) =>
    POST(
      new Request("http://test/api/chat", {
        method: "POST",
        body: JSON.stringify({ sabotage, messages: [] }),
      }),
    );

  it("returns a 429 and a 503 on request", async () => {
    expect((await call("rate-limit")).status).toBe(429);
    expect((await call("error")).status).toBe(503);
  });

  it("is ignored in production", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    expect((await call("rate-limit")).status).not.toBe(429);
    vi.unstubAllEnvs();
  });
});

describe("a failure mid-stream", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
  });

  // The real route handler stands in for the network, so this exercises the
  // whole path: request body, SSE stream, useChat's error, the designed UI.
  async function sendWith(mode: string) {
    window.history.replaceState({}, "", `/chat?sabotage=${mode}`);
    vi.stubGlobal("fetch", (_url: string, init: RequestInit) =>
      POST(new Request("http://test/api/chat", init)),
    );
    const user = userEvent.setup();
    render(<Chat id="t" initialMessages={[]} onPersist={() => {}} />);
    await user.type(screen.getByLabelText(/message to sprintwise/i), "How is my sprint?");
    await user.click(screen.getByRole("button", { name: /send/i }));
    return user;
  }

  it("keeps the partial reply and offers a retry that names the message", async () => {
    const user = await sendWith("midstream");
    const alert = await screen.findByRole("alert", {}, { timeout: 4000 });
    expect(alert).toHaveTextContent("The assistant is unavailable");
    expect(alert).toHaveTextContent("cut off");
    expect(alert).toHaveTextContent("How is my sprint?");
    expect(screen.getByText(/Your sprint is moving along/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /retry last message/i }));
    // The retry runs the same request again and fails the same way.
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("cut off"), { timeout: 4000 });
  });

  it("shows a dropped connection as interrupted", async () => {
    await sendWith("drop");
    expect(await screen.findByRole("alert", {}, { timeout: 4000 })).toHaveTextContent("connection dropped");
  });

  it("contains a malformed tool result to one card", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await sendWith("bad-tool");
    expect(await screen.findByText("Couldn't show this result", {}, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.getByLabelText(/message to sprintwise/i)).toBeInTheDocument();
  });
});
