import { describe, expect, it } from "vitest";

import { actions, getSprintwiseState } from "@/lib/sprintwise";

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
  placeTask,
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

describe("placing a task", () => {
  const t = (id: string, status: "todo" | "done" = "todo", sprintId = "s1") => ({ id, sprintId, title: id, status });
  const ids = (tasks: { id: string }[]) => tasks.map((x) => x.id);
  const list = [t("a"), t("b"), t("c"), t("d", "done")];

  it("reorders inside a column, before the chosen card", () => {
    expect(ids(placeTask(list, "c", "todo", "a"))).toEqual(["c", "a", "b", "d"]);
    expect(ids(placeTask(list, "a", "todo", "c"))).toEqual(["b", "a", "c", "d"]);
  });

  it("puts a card last in its column when no card is named", () => {
    expect(ids(placeTask(list, "a", "todo", null))).toEqual(["b", "c", "a", "d"]);
  });

  it("moves across columns to an exact spot, or to the end of the target", () => {
    const moved = placeTask(list, "a", "done", null);
    expect(ids(moved)).toEqual(["b", "c", "d", "a"]);
    expect(moved.find((x) => x.id === "a")?.status).toBe("done");
    expect(ids(placeTask(list, "a", "done", "d"))).toEqual(["b", "c", "a", "d"]);
  });

  it("lands in an empty column at the end, and ignores unknown ids", () => {
    expect(ids(placeTask([t("a"), t("b")], "a", "done", null))).toEqual(["b", "a"]);
    expect(placeTask(list, "zzz", "todo", null)).toBe(list);
    expect(placeTask(list, "a", "todo", "zzz")).toBe(list);
    expect(placeTask(list, "a", "todo", "a")).toBe(list);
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

describe("editing the example sprint", () => {
  it("updates a sprint and renames a task in place", () => {
    window.localStorage.clear();
    actions.reset();
    const before = getSprintwiseState()!;
    const sprint = before.sprints[0];
    const task = before.tasks.find((t) => t.sprintId === sprint.id)!;

    actions.updateSprint(sprint.id, { name: "Renamed", goal: "A new goal", start: "2026-12-07", days: "10" });
    actions.renameTask(task.id, "A better title");

    const after = getSprintwiseState()!;
    expect(after.sprints[0]).toMatchObject({ name: "Renamed", goal: "A new goal", start: "2026-12-07", days: 10 });
    expect(after.tasks.find((t) => t.id === task.id)?.title).toBe("A better title");
    expect(after.tasks).toHaveLength(before.tasks.length);
  });
});
