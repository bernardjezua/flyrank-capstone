import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SprintHealthCard } from "@/components/chat/sprint-health-card";
import { seedState } from "@/lib/sprint-data";
import { createChatTools, userFacingToolError } from "@/lib/chat-tools";
import type { SprintHealthPart } from "@/lib/chat-tools";
import {
  computeSprintHealth,
  SprintHealthError,
  snapshotSchema,
  type SprintSnapshot,
} from "@/lib/sprint-health";

const snapshot: SprintSnapshot = {
  today: "2026-03-04", // Wednesday, day 3 of 5
  activeSprintId: "s1",
  sprints: [
    { id: "s1", name: "Launch", goal: "Ship it", start: "2026-03-02", days: 5 },
    { id: "s2", name: "Empty", goal: "", start: "2026-03-02", days: 5 },
  ],
  tasks: [
    { id: "a", sprintId: "s1", title: "Write copy", status: "done" },
    { id: "b", sprintId: "s1", title: "Wire route", status: "done" },
    { id: "c", sprintId: "s1", title: "Review spacing", status: "review" },
    { id: "d", sprintId: "s1", title: "Plan retro", status: "todo" },
  ],
};

describe("computeSprintHealth", () => {
  it("scores the active sprint against the calendar", () => {
    const h = computeSprintHealth(snapshot);
    expect(h.sprint).toMatchObject({ name: "Launch", day: 3, phase: "active" });
    expect(h.counts).toMatchObject({ done: 2, review: 1, todo: 1, backlog: 0 });
    expect(h.donePercent).toBe(50);
    expect(h.elapsedPercent).toBe(60);
    expect(h.score).toBe(100); // 2.75 weighted tasks of 4 is ahead of 60% of the time
    expect(h.verdict).toBe("on-track");
    expect(h.open).toEqual(["Review spacing"]);
  });

  it("finds a sprint by name, case-insensitively", () => {
    expect(() => computeSprintHealth(snapshot, "empty")).toThrow(/no tasks/);
    expect(() => computeSprintHealth(snapshot, "nope")).toThrow(SprintHealthError);
  });

  it("treats generic phrases as the sprint on the board", () => {
    for (const phrase of ["current sprint", "my sprint", "the active sprint", " "]) {
      expect(computeSprintHealth(snapshot, phrase).sprint.name).toBe("Launch");
    }
  });

  it("accepts the app's own seed data and clips overlong text", () => {
    const seed = seedState("2026-03-04");
    expect(snapshotSchema.safeParse({ today: "2026-03-04", ...seed }).success).toBe(true);
    const long = { ...snapshot, tasks: [{ ...snapshot.tasks[0], title: "x".repeat(500) }] };
    expect(snapshotSchema.parse(long).tasks[0].title).toHaveLength(120);
  });

  it("has no score before the sprint starts", () => {
    const h = computeSprintHealth({ ...snapshot, today: "2026-02-20" });
    expect(h.score).toBeNull();
    expect(h.verdict).toBe("not-started");
  });

  it("rejects an oversized or malformed snapshot", () => {
    expect(snapshotSchema.safeParse({ ...snapshot, today: "tomorrow" }).success).toBe(false);
    expect(snapshotSchema.safeParse({ ...snapshot, tasks: Array(501).fill(snapshot.tasks[0]) }).success).toBe(false);
  });
});

describe("sprintHealth tool", () => {
  const run = (snap: SprintSnapshot | null, sprint?: string) =>
    Promise.resolve(
      createChatTools(snap).sprintHealth.execute!({ sprint }, { toolCallId: "t", messages: [], context: {} as never }),
    );

  it("returns the typed result", async () => {
    await expect(run(snapshot)).resolves.toMatchObject({ total: 4 });
  });

  it("fails with a user-facing message when data is off", async () => {
    const err = await run(null).catch((e: unknown) => e);
    expect(userFacingToolError(err)).toMatch(/turned off/);
    expect(userFacingToolError(new Error("boom"))).toBeNull();
  });
});

describe("SprintHealthCard", () => {
  const base = { type: "tool-sprintHealth", toolCallId: "t1" } as const;

  it("renders a distinct view for each state", () => {
    const { container, rerender } = render(
      <SprintHealthCard part={{ ...base, state: "input-streaming", input: undefined } as SprintHealthPart} />,
    );
    expect(screen.getByText("Preparing a sprint health check")).toBeInTheDocument();

    rerender(
      <SprintHealthCard part={{ ...base, state: "input-available", input: { sprint: "Launch" } } as SprintHealthPart} />,
    );
    expect(screen.getByText("Checking sprint health")).toBeInTheDocument();
    expect(screen.getByText(/Launch/)).toBeInTheDocument();

    rerender(
      <SprintHealthCard
        part={{ ...base, state: "output-available", input: {}, output: computeSprintHealth(snapshot) } as SprintHealthPart}
      />,
    );
    expect(screen.getByRole("heading", { name: "Launch" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /2 Done/ })).toBeInTheDocument();
    expect(screen.getByText("On track")).toBeInTheDocument();

    rerender(
      <SprintHealthCard
        part={{ ...base, state: "output-error", input: {}, errorText: "Sprint data is turned off." } as SprintHealthPart}
        onRetry={() => {}}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Sprint data is turned off.");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(container.querySelector("[role=progressbar]")).toBeNull();
  });
});
