import { z } from "zod";

export const COLUMNS = [
  { id: "backlog", label: "Backlog" },
  { id: "todo", label: "To do" },
  { id: "progress", label: "In progress" },
  { id: "review", label: "In review" },
  { id: "done", label: "Done" },
] as const;

export type ColumnId = (typeof COLUMNS)[number]["id"];

const COLUMN_IDS = COLUMNS.map((c) => c.id) as [ColumnId, ...ColumnId[]];

export const taskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Enter a task title.")
    .max(80, "Keep the title to 80 characters or fewer."),
  notes: z.string().trim().max(200, "Keep notes to 200 characters or fewer."),
  column: z.enum(COLUMN_IDS),
});

export type TaskFormValues = z.infer<typeof taskFormSchema>;

const taskSchema = taskFormSchema.extend({ id: z.string().min(1) });

export type Task = z.infer<typeof taskSchema>;

export const SEED_TASKS: Task[] = [
  { id: "seed-1", title: "Plan the sprint goal", notes: "", column: "done" },
  {
    id: "seed-2",
    title: "Draft the board layout",
    notes: "Five columns, mobile first.",
    column: "progress",
  },
  { id: "seed-3", title: "Write the sprint review notes", notes: "", column: "backlog" },
];

export function columnLabel(id: ColumnId): string {
  return COLUMNS.find((c) => c.id === id)?.label ?? id;
}

/** Validates stored data at the boundary; falls back to the seed on anything unexpected. */
export function parseTasks(raw: string | null): Task[] {
  if (raw === null) return SEED_TASKS;
  try {
    const result = z.array(taskSchema).safeParse(JSON.parse(raw));
    return result.success ? result.data : SEED_TASKS;
  } catch {
    return SEED_TASKS;
  }
}

export function addTask(tasks: Task[], values: TaskFormValues, id: string): Task[] {
  return [...tasks, { id, ...values }];
}

export function removeTask(tasks: Task[], id: string): Task[] {
  return tasks.filter((t) => t.id !== id);
}

/** Moves a task one column left (-1) or right (1); a no-op at either edge. */
export function moveTask(tasks: Task[], id: string, direction: -1 | 1): Task[] {
  return tasks.map((task) => {
    if (task.id !== id) return task;
    const index = COLUMNS.findIndex((c) => c.id === task.column);
    const target = COLUMNS[index + direction];
    return target ? { ...task, column: target.id } : task;
  });
}
