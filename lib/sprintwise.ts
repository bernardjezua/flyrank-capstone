import { useSyncExternalStore } from "react";

import { toIso } from "@/lib/dates";
import {
  seedState,
  type Sprint,
  type SprintFormValues,
  type State,
  type Status,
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
  if (typeof window === "undefined") return null;
  state ??= read();
  return state;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      state = read();
      listeners.forEach((l) => l());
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
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked: the app keeps working for this session.
  }
  listeners.forEach((l) => l());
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
    commit({ ...s, sprints: [...s.sprints, sprint], activeSprintId: sprint.id });
    return sprint.id;
  },

  deleteSprint(sprintId: string) {
    const s = current();
    const sprints = s.sprints.filter((x) => x.id !== sprintId);
    commit({
      ...s,
      sprints,
      tasks: s.tasks.filter((t) => t.sprintId !== sprintId),
      activeSprintId:
        s.activeSprintId === sprintId ? (sprints.at(-1)?.id ?? null) : s.activeSprintId,
    });
  },

  setActiveSprint(sprintId: string) {
    commit({ ...current(), activeSprintId: sprintId });
  },

  addTask(sprintId: string, values: TaskFormValues) {
    const s = current();
    commit({
      ...s,
      tasks: [...s.tasks, { id: id(), sprintId, title: values.title, status: values.status }],
    });
  },

  moveTask(taskId: string, status: Status) {
    const s = current();
    commit({ ...s, tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)) });
  },

  deleteTask(taskId: string) {
    const s = current();
    commit({ ...s, tasks: s.tasks.filter((t) => t.id !== taskId) });
  },

  setSprintDays(days: number) {
    const s = current();
    commit({ ...s, settings: { ...s.settings, sprintDays: days } });
  },

  setCoachContext(on: boolean) {
    const s = current();
    commit({ ...s, settings: { ...s.settings, coachContext: on } });
  },

  /** Wipes everything and restores the example sprint. */
  reset() {
    commit(seedState(toIso(new Date())));
  },
};
