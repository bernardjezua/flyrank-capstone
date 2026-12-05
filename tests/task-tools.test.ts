import { describe, expect, it, vi } from "vitest";

import type { State } from "@/lib/sprint-data";
import { runTaskTool, TaskToolError, type TaskToolApi } from "@/lib/task-tools";

const state: State = {
  sprints: [
    { id: "s1", name: "Launch", goal: "", start: "2026-03-02", days: 5 },
    { id: "s2", name: "Polish", goal: "", start: "2026-03-09", days: 5 },
  ],
  tasks: [
    { id: "a", sprintId: "s1", title: "Write copy", status: "todo" },
    { id: "b", sprintId: "s1", title: "Write tests", status: "progress" },
    { id: "c", sprintId: "s2", title: "Fix spacing", status: "backlog" },
  ],
  settings: { sprintDays: 5, coachContext: true },
  activeSprintId: "s1",
};

const api = (): TaskToolApi => ({
  addTask: vi.fn(),
  renameTask: vi.fn(),
  moveTask: vi.fn(),
  deleteTask: vi.fn(),
});

describe("board tools run for the assistant", () => {
  it("adds to the active sprint, in To do unless told otherwise", () => {
    const a = api();
    expect(runTaskTool(state, "addTask", { title: " Ship it " }, a)).toMatchObject({
      action: "added", title: "Ship it", column: "todo", sprint: "Launch",
    });
    expect(a.addTask).toHaveBeenCalledWith("s1", { title: "Ship it", status: "todo" });
    runTaskTool(state, "addTask", { title: "Plan", column: "backlog", sprint: "the Polish sprint" }, a);
    expect(a.addTask).toHaveBeenLastCalledWith("s2", { title: "Plan", status: "backlog" });
  });

  it("finds a task by part of its title, ignoring case", () => {
    const a = api();
    const change = runTaskTool(state, "moveTask", { task: "COPY", column: "done" }, a);
    expect(a.moveTask).toHaveBeenCalledWith("a", "done");
    expect(change).toMatchObject({ action: "moved", column: "done" });
  });

  it("renames and deletes", () => {
    const a = api();
    expect(runTaskTool(state, "renameTask", { task: "write tests", title: "Write more tests" }, a)).toMatchObject({
      action: "renamed", previousTitle: "Write tests", title: "Write more tests",
    });
    expect(a.renameTask).toHaveBeenCalledWith("b", "Write more tests");
    expect(runTaskTool(state, "deleteTask", { task: "Write copy" }, a)).toMatchObject({ action: "deleted", column: null });
    expect(a.deleteTask).toHaveBeenCalledWith("a");
  });

  it("refuses instead of guessing when a name is ambiguous or unknown", () => {
    const a = api();
    expect(() => runTaskTool(state, "deleteTask", { task: "write" }, a)).toThrow(/More than one/);
    expect(() => runTaskTool(state, "deleteTask", { task: "nothing" }, a)).toThrow(TaskToolError);
    expect(() => runTaskTool(state, "addTask", { title: "x", sprint: "Nope" }, a)).toThrow(/No sprint matches/);
    expect(() => runTaskTool(state, "addTask", { title: "   " }, a)).toThrow(/needs a title/);
    expect(a.deleteTask).not.toHaveBeenCalled();
  });

  it("only looks inside the chosen sprint", () => {
    expect(() => runTaskTool(state, "moveTask", { task: "spacing", column: "done" }, api())).toThrow(/No task/);
  });
});
