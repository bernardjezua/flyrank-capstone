import { boardStateSchema } from "./schema";
import type { BoardStorage } from "./types";

export const STORAGE_KEY = "sprintwise:board:v1";

/** Browser-only. Anything unreadable or inconsistent is treated as "no saved board". */
export const localStorageStorage: BoardStorage = {
  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw === null) return null;
      const parsed = boardStateSchema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  },
  save(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or blocked (private mode): the board keeps working in memory.
    }
  },
};
