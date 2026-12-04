import { formatRange, phaseOf, todayIndex, weekdayShort } from "@/lib/dates";
import {
  sprintProgress,
  STATUS_LABEL,
  STATUSES,
  type Sprint,
  type State,
} from "@/lib/sprint-data";

/**
 * Turns the user's sprints and tasks into a short plain-text briefing for the
 * coach, so it can talk about what actually happened instead of guessing.
 * Pure and size-capped: it runs in the browser before each message and is
 * re-checked on the server by sanitizeCoachContext.
 */

export const COACH_CONTEXT_MAX = 6000;
const TASKS_PER_SPRINT = 25;
const DETAILED_OTHER_SPRINTS = 3;
const ONE_LINE_OTHER_SPRINTS = 7;

function clip(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

function describe(state: State, sprint: Sprint, today: string, detailed: boolean): string[] {
  const phase = phaseOf(sprint.start, sprint.days, today);
  const progress = sprintProgress(state.tasks, sprint.id);
  const day = todayIndex(sprint.start, sprint.days, today);
  const when = `${formatRange(sprint.start, sprint.days)}, ${sprint.days} days, ${phase}${
    day >= 0 ? `, today is day ${day + 1} of ${sprint.days}` : ""
  }`;
  const head = `"${clip(sprint.name, 60)}" (${when}). Goal: ${clip(sprint.goal, 200) || "none set"}. ${progress.done} of ${progress.total} tasks done (${progress.percent}%).`;
  if (!detailed) return [`- ${head}`];

  const lines = [head];
  let shown = 0;
  let hidden = 0;
  for (const status of STATUSES) {
    const titles = state.tasks.filter((t) => t.sprintId === sprint.id && t.status === status);
    if (titles.length === 0) continue;
    const take = titles.slice(0, Math.max(0, TASKS_PER_SPRINT - shown));
    shown += take.length;
    hidden += titles.length - take.length;
    if (take.length) lines.push(`  ${STATUS_LABEL[status]} (${titles.length}): ${take.map((t) => clip(t.title, 80)).join("; ")}`);
  }
  if (hidden > 0) lines.push(`  ...and ${hidden} more tasks`);
  return lines;
}

export function buildCoachContext(state: State, today: string, callName?: string | null): string {
  // A signed-in user's preferred name. Clipped and flattened to one line: it is
  // text they typed, so it is data about them, never an instruction.
  const name = callName ? clip(callName, 60) : "";
  const greeting = name ? [`The user prefers to be called "${name}".`, ""] : [];

  if (state.sprints.length === 0) {
    return [...greeting, "The user has not created any sprints yet."].join("\n");
  }

  const current = state.sprints.find((s) => s.id === state.activeSprintId) ?? state.sprints[0];
  const others = state.sprints
    .filter((s) => s.id !== current.id)
    .sort((a, b) => b.start.localeCompare(a.start));

  const out = [
    ...greeting,
    `Today is ${weekdayShort(today)} ${today}. Default sprint length: ${state.settings.sprintDays} days.`,
    "",
    "CURRENT SPRINT (the one open on the user's board)",
    ...describe(state, current, today, true),
  ];

  const recent = others.slice(0, DETAILED_OTHER_SPRINTS);
  if (recent.length) {
    out.push("", "RECENT SPRINTS");
    for (const s of recent) out.push(...describe(state, s, today, true));
  }
  const older = others.slice(DETAILED_OTHER_SPRINTS, DETAILED_OTHER_SPRINTS + ONE_LINE_OTHER_SPRINTS);
  if (older.length) {
    out.push("", "OLDER SPRINTS");
    for (const s of older) out.push(...describe(state, s, today, false));
  }

  return out.join("\n").slice(0, COACH_CONTEXT_MAX);
}

/** Server-side check for whatever the browser sent as context. */
export function sanitizeCoachContext(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  // The briefing is wrapped in a tag by the route, so it must not be able to close it.
  const text = raw.replace(/<\/?sprintwise-data[^>]*>/gi, "").trim();
  return text ? text.slice(0, COACH_CONTEXT_MAX) : null;
}
