import { STATUS_LABEL, type Sprint, type State, type Status, type Task } from "@/lib/sprint-data";

/**
 * What the assistant's board tools do once the browser runs them. The data lives in
 * the user's browser (localStorage for visitors, their account for members), so the
 * model only asks and this code makes the change through the same actions the board
 * uses. Pure apart from the `api` it is given, so it is tested without a browser.
 */

export const TASK_TOOLS = ["addTask", "renameTask", "moveTask", "deleteTask"] as const;
export type TaskToolName = (typeof TASK_TOOLS)[number];

export const isTaskTool = (name: string): name is TaskToolName =>
  (TASK_TOOLS as readonly string[]).includes(name);

export type TaskChange = {
  action: "added" | "renamed" | "moved" | "deleted";
  title: string;
  /** The column the task is in now (null once deleted). */
  column: Status | null;
  sprint: string;
  /** The old title, for a rename. */
  previousTitle?: string;
};

export type TaskToolInput = { title?: string; task?: string; column?: Status; sprint?: string };

export type TaskToolApi = {
  addTask(sprintId: string, values: { title: string; status: Status }): void;
  renameTask(taskId: string, title: string): void;
  moveTask(taskId: string, status: Status, beforeId?: string | null): void;
  deleteTask(taskId: string): void;
};

/** A failure written for the user, shown as the card's detail. */
export class TaskToolError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TaskToolError";
  }
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

function resolveSprint(state: State, name?: string): Sprint {
  if (state.sprints.length === 0) {
    throw new TaskToolError("There are no sprints yet. Create one on the Sprints screen first.");
  }
  // The model often fills the field with "current sprint": that means the one on the board.
  const wanted = name
    ? norm(name.replace(/\b(the|my|our|this|current|active|open|latest|sprint|board)\b/gi, ""))
    : "";
  if (!wanted) return state.sprints.find((s) => s.id === state.activeSprintId) ?? state.sprints[0];
  const found = state.sprints.find((s) => norm(s.name).includes(wanted));
  if (!found) {
    const names = state.sprints.map((s) => `"${s.name}"`).join(", ");
    throw new TaskToolError(`No sprint matches "${name}". Your sprints: ${names}.`);
  }
  return found;
}

function resolveTask(tasks: Task[], sprint: Sprint, query: string | undefined): Task {
  const wanted = norm(query ?? "");
  if (!wanted) throw new TaskToolError("Which task? Name it as it appears on the board.");
  const mine = tasks.filter((t) => t.sprintId === sprint.id);
  const exact = mine.filter((t) => norm(t.title) === wanted);
  const matches = exact.length ? exact : mine.filter((t) => norm(t.title).includes(wanted));
  if (matches.length === 1) return matches[0];
  if (matches.length === 0) {
    throw new TaskToolError(`No task in "${sprint.name}" matches "${query}".`);
  }
  const titles = matches.slice(0, 5).map((t) => `"${t.title}"`).join(", ");
  throw new TaskToolError(`More than one task matches "${query}": ${titles}. Ask which one.`);
}

function cleanTitle(raw: string | undefined): string {
  const title = (raw ?? "").trim();
  if (!title) throw new TaskToolError("A task needs a title.");
  if (title.length > 120) throw new TaskToolError("Keep the task title under 120 characters.");
  return title;
}

/** Runs one board tool call. Throws a TaskToolError when it cannot. */
export function runTaskTool(
  state: State,
  tool: TaskToolName,
  input: TaskToolInput,
  api: TaskToolApi,
): TaskChange {
  const sprint = resolveSprint(state, input.sprint);

  if (tool === "addTask") {
    const title = cleanTitle(input.title);
    const status = input.column ?? "todo";
    api.addTask(sprint.id, { title, status });
    return { action: "added", title, column: status, sprint: sprint.name };
  }

  const task = resolveTask(state.tasks, sprint, input.task);

  if (tool === "renameTask") {
    const title = cleanTitle(input.title);
    api.renameTask(task.id, title);
    return { action: "renamed", title, column: task.status, sprint: sprint.name, previousTitle: task.title };
  }
  if (tool === "moveTask") {
    if (!input.column) throw new TaskToolError(`Which column? Choose one of ${Object.values(STATUS_LABEL).join(", ")}.`);
    api.moveTask(task.id, input.column);
    return { action: "moved", title: task.title, column: input.column, sprint: sprint.name };
  }
  api.deleteTask(task.id);
  return { action: "deleted", title: task.title, column: null, sprint: sprint.name };
}
