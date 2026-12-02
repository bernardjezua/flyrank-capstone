import { z } from "zod";

import { isIsoDate, mondayOf } from "@/lib/dates";

/* ---------------------------------------------------------------- types */

export const STATUSES = ["backlog", "todo", "progress", "review", "done"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  backlog: "Backlog",
  todo: "To do",
  progress: "In progress",
  review: "Review",
  done: "Done",
};

export const SPRINT_LENGTHS = ["5", "7", "10", "14"] as const;

export type Sprint = {
  id: string;
  name: string;
  goal: string;
  /** First day, "YYYY-MM-DD". */
  start: string;
  days: number;
};

export type Task = {
  id: string;
  sprintId: string;
  title: string;
  status: Status;
};

export type Settings = {
  sprintDays: number;
  /** Whether the assistant may see the user's sprints and tasks. */
  coachContext: boolean;
};

export type State = {
  sprints: Sprint[];
  tasks: Task[];
  settings: Settings;
  activeSprintId: string | null;
};

/* -------------------------------------------------------------- schemas */

export const sprintFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Give the sprint a name")
    .max(60, "Keep the name under 60 characters"),
  goal: z.string().trim().max(200, "Keep the goal under 200 characters"),
  start: z.string().refine(isIsoDate, "Pick a valid start date"),
  days: z.enum(SPRINT_LENGTHS),
});
export type SprintFormValues = z.infer<typeof sprintFormSchema>;

export const taskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Describe the task")
    .max(120, "Keep the task under 120 characters"),
  status: z.enum(STATUSES),
});
export type TaskFormValues = z.infer<typeof taskFormSchema>;

export const settingsFormSchema = z.object({
  sprintDays: z.enum(SPRINT_LENGTHS),
  coachContext: z.boolean(),
});
export type SettingsFormValues = z.infer<typeof settingsFormSchema>;

/* ----------------------------------------------------- pure state logic */

export function nextStatus(status: Status, direction: 1 | -1): Status | null {
  return STATUSES[STATUSES.indexOf(status) + direction] ?? null;
}

export function sprintProgress(tasks: Task[], sprintId: string) {
  const mine = tasks.filter((t) => t.sprintId === sprintId);
  const done = mine.filter((t) => t.status === "done").length;
  return { total: mine.length, done, percent: mine.length ? Math.round((done / mine.length) * 100) : 0 };
}

const id = () => crypto.randomUUID();

/** The example data a first-time visitor sees, anchored to the current week. */
export function seedState(today: string): State {
  const sprintId = id();
  const titles: [string, Status][] = [
    ["Draft onboarding copy", "done"],
    ["Wire up the chat route", "done"],
    ["Review board column spacing", "review"],
    ["Write the sprint goal", "progress"],
    ["Plan the retro", "todo"],
    ["Import last sprint's leftovers", "backlog"],
  ];
  return {
    sprints: [
      {
        id: sprintId,
        name: "Example sprint",
        goal: "Ship the first version of Sprintwise",
        start: mondayOf(today),
        days: 5,
      },
    ],
    tasks: titles.map(([title, status]) => ({ id: id(), sprintId, title, status })),
    settings: { sprintDays: 5, coachContext: true },
    activeSprintId: sprintId,
  };
}
