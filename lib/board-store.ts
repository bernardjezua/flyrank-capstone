import { useMemo, useSyncExternalStore } from "react";

import { parseTasks, type Task } from "@/lib/board";

const STORAGE_KEY = "sprintwise:board:v1";

// undefined = not read yet. The in-memory copy keeps the board working
// even when localStorage is blocked or full.
let current: string | null | undefined;
const listeners = new Set<() => void>();

function read(): string | null {
  if (current === undefined) {
    try {
      current = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      current = null;
    }
  }
  return current;
}

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      current = undefined;
      emit();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function updateTasks(update: (tasks: Task[]) => Task[]) {
  current = JSON.stringify(update(parseTasks(read())));
  try {
    window.localStorage.setItem(STORAGE_KEY, current);
  } catch {
    // Keep the in-memory copy; changes last until the page is closed.
  }
  emit();
}

export function useTasks(): Task[] {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  return useMemo(() => parseTasks(raw), [raw]);
}
