import type { SupabaseClient } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";

import { toIso } from "@/lib/dates";
import {
  placeTask,
  seedState,
  type Sprint,
  type SprintFormValues,
  type State,
  type Status,
  type Task,
  type TaskFormValues,
} from "@/lib/sprint-data";

// Types, schemas and pure helpers live in sprint-data.ts so server components
// can import them. Re-exported here so client code has one import path.
export * from "@/lib/sprint-data";

const id = () => crypto.randomUUID();

/* ----------------------------------------------------------- the store */

const KEY = "sprintwise-data-v1";

// null means "not loaded yet": always the case on the server and the first
// client render, so server and client markup match.
let state: State | null = null;
const listeners = new Set<() => void>();

// Where the data lives. Visitors: this browser (localStorage). Members: their
// Supabase account, with the same instant, optimistic updates on top.
type Remote = { client: SupabaseClient; userId: string };
let remote: Remote | null = null;
// True while a member's data is on its way, so pages show a loading state
// instead of the demo data.
let loading = false;
let syncError: string | null = null;

function read(): State {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<State>;
      if (Array.isArray(parsed.sprints) && Array.isArray(parsed.tasks)) {
        return {
          sprints: parsed.sprints,
          tasks: parsed.tasks,
          settings: {
            sprintDays: parsed.settings?.sprintDays ?? 5,
            coachContext: parsed.settings?.coachContext ?? true,
          },
          activeSprintId: parsed.activeSprintId ?? parsed.sprints[0]?.id ?? null,
        };
      }
    }
  } catch {
    // Corrupt or blocked storage: fall through to a fresh start.
  }
  return seedState(toIso(new Date()));
}

function getSnapshot(): State | null {
  if (typeof window === "undefined" || loading) return null;
  state ??= read();
  return state;
}

function notify() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    // Another tab changed the demo data. A member's data is not in localStorage.
    if (e.key === KEY && !remote) {
      state = read();
      notify();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function commit(next: State) {
  state = next;
  // A member's data goes to Supabase (see push). Never overwrite the demo copy.
  if (!remote) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Storage full or blocked: the app keeps working for this session.
    }
  }
  notify();
}

/** The current state outside React (for building a request), or null on the server. */
export function getSprintwiseState(): State | null {
  return getSnapshot();
}

/** Returns the whole state, or null until the browser has loaded it. */
export function useSprintwise(): State | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

function current(): State {
  const s = getSnapshot();
  if (!s) throw new Error("Sprintwise data is only available in the browser");
  return s;
}

/* ------------------------------------------------------- Supabase sync */

type Result = PromiseLike<{ error: { message: string } | null }>;

// One write at a time, in order: a task is never inserted before its sprint.
let queue: Promise<void> = Promise.resolve();

/** Sends a change to Supabase. On failure, reloads the saved data and tells the user. */
function push(run: (r: Remote) => Result) {
  const r = remote;
  if (!r) return;
  queue = queue.then(async () => {
    if (remote !== r) return;
    try {
      const { error } = await run(r);
      if (error) throw new Error(error.message);
    } catch (error) {
      console.error("[sprintwise] sync failed:", error);
      syncError = "Your last change could not be saved. We restored your saved data.";
      await load(r).catch(() => undefined);
      notify();
    }
  });
}

const sprintRow = (x: Sprint) => ({
  id: x.id,
  name: x.name,
  goal: x.goal,
  start_date: x.start,
  days: x.days,
});
const taskRow = (t: Task, position: number) => ({
  id: t.id,
  position,
  sprint_id: t.sprintId,
  title: t.title,
  status: t.status,
});
const saveSettings = (r: Remote, s: State) =>
  r.client.from("user_settings").upsert({
    user_id: r.userId,
    sprint_days: s.settings.sprintDays,
    coach_context: s.settings.coachContext,
    active_sprint_id: s.activeSprintId,
    updated_at: new Date().toISOString(),
  });

/** Reads a member's data. Null means they have never saved anything. */
async function fetchRemote(r: Remote): Promise<State | null> {
  const [sprints, tasks, settings] = await Promise.all([
    r.client
      .from("sprints")
      .select("id,name,goal,start_date,days")
      .order("start_date")
      .order("created_at"),
    r.client
      .from("tasks")
      .select("id,sprint_id,title,status")
      .order("position")
      .order("created_at"),
    r.client
      .from("user_settings")
      .select("sprint_days,coach_context,active_sprint_id")
      .maybeSingle(),
  ]);
  const failed = sprints.error ?? tasks.error ?? settings.error;
  if (failed) throw new Error(failed.message);
  const sprintRows = sprints.data ?? [];
  const taskRows = tasks.data ?? [];
  if (!settings.data && sprintRows.length === 0) return null;

  const list: Sprint[] = sprintRows.map((x) => ({
    id: x.id,
    name: x.name,
    goal: x.goal,
    start: x.start_date,
    days: x.days,
  }));
  const active = settings.data?.active_sprint_id as string | null | undefined;
  return {
    sprints: list,
    tasks: taskRows.map((t) => ({
      id: t.id,
      sprintId: t.sprint_id,
      title: t.title,
      status: t.status as Status,
    })),
    settings: {
      sprintDays: settings.data?.sprint_days ?? 5,
      coachContext: settings.data?.coach_context ?? true,
    },
    activeSprintId: list.some((x) => x.id === active) ? (active as string) : (list[0]?.id ?? null),
  };
}

async function writeAll(r: Remote, s: State) {
  if (s.sprints.length) {
    const { error } = await r.client.from("sprints").insert(s.sprints.map(sprintRow));
    if (error) throw new Error(error.message);
  }
  if (s.tasks.length) {
    const { error } = await r.client.from("tasks").insert(s.tasks.map((t, i) => taskRow(t, i)));
    if (error) throw new Error(error.message);
  }
  const { error } = await saveSettings(r, s);
  if (error) throw new Error(error.message);
}

async function load(r: Remote) {
  let next = await fetchRemote(r);
  if (!next) {
    // First sign-in: the new account starts with whatever was built in the demo.
    next = read();
    await writeAll(r, next);
  }
  if (remote === r) state = next;
}

/** Switches the store to a member's Supabase data. Safe to call again for the same user. */
export async function attachRemote(client: SupabaseClient, userId: string) {
  if (remote?.userId === userId) return;
  const r: Remote = { client, userId };
  remote = r;
  loading = true;
  syncError = null;
  state = null;
  queue = Promise.resolve();
  notify();
  try {
    await load(r);
  } catch (error) {
    console.error("[sprintwise] load failed:", error);
    syncError = "Something went wrong. Try again later.";
    if (remote === r) state = seedState(toIso(new Date()));
  } finally {
    if (remote === r) loading = false;
    notify();
  }
}

/** Back to the demo (this browser's data) after signing out. */
export function detachRemote() {
  if (!remote) return;
  remote = null;
  loading = false;
  syncError = null;
  state = null;
  queue = Promise.resolve();
  notify();
}

export function useSyncError(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => syncError,
    () => null,
  );
}

export function dismissSyncError() {
  syncError = null;
  notify();
}

/* ------------------------------------------------------------- actions */

export const actions = {
  addSprint(values: SprintFormValues): string {
    const s = current();
    const sprint: Sprint = {
      id: id(),
      name: values.name,
      goal: values.goal,
      start: values.start,
      days: Number(values.days),
    };
    const next = { ...s, sprints: [...s.sprints, sprint], activeSprintId: sprint.id };
    commit(next);
    push((r) => r.client.from("sprints").insert(sprintRow(sprint)));
    push((r) => saveSettings(r, next));
    return sprint.id;
  },

  updateSprint(sprintId: string, values: SprintFormValues) {
    const s = current();
    const sprint = s.sprints.find((x) => x.id === sprintId);
    if (!sprint) return;
    const updated: Sprint = {
      ...sprint,
      name: values.name,
      goal: values.goal,
      start: values.start,
      days: Number(values.days),
    };
    commit({ ...s, sprints: s.sprints.map((x) => (x.id === sprintId ? updated : x)) });
    push((r) => r.client.from("sprints").update(sprintRow(updated)).eq("id", sprintId));
  },

  deleteSprint(sprintId: string) {
    const s = current();
    const sprints = s.sprints.filter((x) => x.id !== sprintId);
    const next = {
      ...s,
      sprints,
      tasks: s.tasks.filter((t) => t.sprintId !== sprintId),
      activeSprintId:
        s.activeSprintId === sprintId ? (sprints.at(-1)?.id ?? null) : s.activeSprintId,
    };
    commit(next);
    // Its tasks go with it (on delete cascade).
    push((r) => r.client.from("sprints").delete().eq("id", sprintId));
    push((r) => saveSettings(r, next));
  },

  setActiveSprint(sprintId: string) {
    const next = { ...current(), activeSprintId: sprintId };
    commit(next);
    push((r) => saveSettings(r, next));
  },

  addTask(sprintId: string, values: TaskFormValues) {
    const s = current();
    const task: Task = { id: id(), sprintId, title: values.title, status: values.status };
    commit({ ...s, tasks: [...s.tasks, task] });
    push((r) => r.client.from("tasks").insert(taskRow(task, s.tasks.length)));
  },

  /** Moves a task to a column, just before `beforeId` (or last when null). Reorders in place too. */
  moveTask(taskId: string, status: Status, beforeId: string | null = null) {
    const s = current();
    const tasks = placeTask(s.tasks, taskId, status, beforeId);
    if (tasks === s.tasks) return;
    commit({ ...s, tasks });
    // Positions are list indexes; only the rows whose index or column changed are written.
    const before = new Map(s.tasks.map((t, i) => [t.id, { i, status: t.status }]));
    const changed = tasks.flatMap((t, i) =>
      before.get(t.id)?.i === i && before.get(t.id)?.status === t.status ? [] : [taskRow(t, i)],
    );
    if (changed.length) push((r) => r.client.from("tasks").upsert(changed));
  },

  renameTask(taskId: string, title: string) {
    const s = current();
    commit({ ...s, tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, title } : t)) });
    push((r) => r.client.from("tasks").update({ title }).eq("id", taskId));
  },

  deleteTask(taskId: string) {
    const s = current();
    commit({ ...s, tasks: s.tasks.filter((t) => t.id !== taskId) });
    push((r) => r.client.from("tasks").delete().eq("id", taskId));
  },

  setSprintDays(days: number) {
    const s = current();
    const next = { ...s, settings: { ...s.settings, sprintDays: days } };
    commit(next);
    push((r) => saveSettings(r, next));
  },

  setCoachContext(on: boolean) {
    const s = current();
    const next = { ...s, settings: { ...s.settings, coachContext: on } };
    commit(next);
    push((r) => saveSettings(r, next));
  },

  /** Wipes everything and restores the example sprint. */
  reset() {
    const next = seedState(toIso(new Date()));
    commit(next);
    push((r) => r.client.from("sprints").delete().eq("user_id", r.userId));
    push(async (r) => {
      try {
        await writeAll(r, next);
        return { error: null };
      } catch (error) {
        return { error: { message: error instanceof Error ? error.message : "write failed" } };
      }
    });
  },
};
