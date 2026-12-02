import { describe, expect, it } from "vitest";

import {
  addDays,
  diffDays,
  endDate,
  formatRange,
  isIsoDate,
  mondayOf,
  phaseOf,
  todayIndex,
} from "@/lib/dates";
import {
  nextStatus,
  seedState,
  sprintFormSchema,
  sprintProgress,
  taskFormSchema,
} from "@/lib/sprint-data";

describe("dates", () => {
  it("computes the last day of a sprint inclusively", () => {
    expect(endDate("2026-11-30", 5)).toBe("2026-12-04");
    expect(endDate("2026-12-01", 1)).toBe("2026-12-01");
  });

  it("crosses month and year boundaries", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(diffDays("2026-12-01", "2026-12-04")).toBe(3);
  });

  it("finds the Monday of a week, including on a Sunday", () => {
    expect(mondayOf("2026-12-02")).toBe("2026-11-30"); // Wednesday
    expect(mondayOf("2026-12-06")).toBe("2026-11-30"); // Sunday
    expect(mondayOf("2026-11-30")).toBe("2026-11-30"); // already Monday
  });

  it("rejects impossible dates", () => {
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("26-02-03")).toBe(false);
    expect(isIsoDate("2026-12-02")).toBe(true);
  });

  it("formats a range and finds today's tick", () => {
    expect(formatRange("2026-11-30", 5)).toBe("30 Nov to 4 Dec");
    expect(todayIndex("2026-11-30", 5, "2026-12-02")).toBe(2);
    expect(todayIndex("2026-11-30", 5, "2026-12-07")).toBe(-1);
  });

  it("classifies a sprint as upcoming, active or finished", () => {
    expect(phaseOf("2026-11-30", 5, "2026-11-29")).toBe("upcoming");
    expect(phaseOf("2026-11-30", 5, "2026-12-04")).toBe("active");
    expect(phaseOf("2026-11-30", 5, "2026-12-05")).toBe("finished");
  });
});

describe("sprint data", () => {
  it("moves a task between neighbouring columns and stops at the ends", () => {
    expect(nextStatus("todo", 1)).toBe("progress");
    expect(nextStatus("todo", -1)).toBe("backlog");
    expect(nextStatus("backlog", -1)).toBeNull();
    expect(nextStatus("done", 1)).toBeNull();
  });

  it("seeds one example sprint for the current week with progress to show", () => {
    const seed = seedState("2026-12-02");
    expect(seed.sprints).toHaveLength(1);
    expect(seed.sprints[0].start).toBe("2026-11-30");
    expect(seed.activeSprintId).toBe(seed.sprints[0].id);
    const progress = sprintProgress(seed.tasks, seed.sprints[0].id);
    expect(progress.done).toBe(2);
    expect(progress.total).toBe(6);
    expect(progress.percent).toBe(33);
  });

  it("reports zero progress for a sprint with no tasks", () => {
    expect(sprintProgress([], "x")).toEqual({ total: 0, done: 0, percent: 0 });
  });
});

describe("form schemas", () => {
  it("requires a trimmed sprint name and a valid start date", () => {
    const base = { goal: "", start: "2026-12-02", days: "5" as const };
    expect(sprintFormSchema.safeParse({ ...base, name: "   " }).success).toBe(false);
    expect(sprintFormSchema.safeParse({ ...base, name: "Sprint 2" }).success).toBe(true);
    expect(
      sprintFormSchema.safeParse({ ...base, name: "Sprint 2", start: "nope" }).success,
    ).toBe(false);
    expect(
      sprintFormSchema.safeParse({ ...base, name: "Sprint 2", days: "6" as never }).success,
    ).toBe(false);
  });

  it("requires a task title and a known column", () => {
    expect(taskFormSchema.safeParse({ title: "", status: "todo" }).success).toBe(false);
    expect(taskFormSchema.safeParse({ title: "Ship it", status: "nowhere" }).success).toBe(false);
    expect(taskFormSchema.safeParse({ title: "Ship it", status: "review" }).success).toBe(true);
  });
});
