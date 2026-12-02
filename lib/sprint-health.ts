import { z } from "zod";

import { formatRange, isIsoDate, phaseOf, todayIndex, type SprintPhase } from "@/lib/dates";
import { STATUSES, type Status } from "@/lib/sprint-data";

/**
 * Pure logic behind the `sprintHealth` chat tool: what the browser sends, how a
 * sprint is scored, and the shape the card renders. No AI SDK or browser APIs,
 * so it runs in tests, on the server and in the client bundle.
 */

/* ------------------------------------------------- what the browser sends */

// Long values are clipped, not rejected: one overlong title in old saved data
// must not make the whole snapshot (and with it the tool) unusable.
const text = (max: number) => z.string().transform((v) => v.slice(0, max));

/** A size-capped copy of the user's sprints and tasks, sent with each message. */
export const snapshotSchema = z.object({
  today: z.string().refine(isIsoDate),
  activeSprintId: z.string().max(64).nullable(),
  sprints: z
    .array(
      z.object({
        id: text(64),
        name: text(60),
        goal: text(200),
        start: z.string().refine(isIsoDate),
        days: z.number().int().min(1).max(31),
      }),
    )
    .max(50),
  tasks: z
    .array(
      z.object({
        id: text(64),
        sprintId: text(64),
        title: text(120),
        status: z.enum(STATUSES),
      }),
    )
    .max(500),
});
export type SprintSnapshot = z.infer<typeof snapshotSchema>;

/* ------------------------------------------------------ what the tool returns */

export type Verdict = "on-track" | "at-risk" | "behind" | "not-started" | "finished";

export type SprintHealth = {
  sprint: {
    name: string;
    goal: string;
    range: string;
    phase: SprintPhase;
    /** 1-based day of the sprint, or null when today is outside it. */
    day: number | null;
    days: number;
  };
  total: number;
  counts: Record<Status, number>;
  donePercent: number;
  /** Share of the sprint's time that has passed, 0 to 100. */
  elapsedPercent: number;
  /** Pace of the work against the calendar, 0 to 100. Null before the sprint starts. */
  score: number | null;
  verdict: Verdict;
  /** Titles of tasks still in progress or review, at most OPEN_LIMIT. */
  open: string[];
};

export const OPEN_LIMIT = 4;

/** A failure the user can be told about as written (unlike an unexpected crash). */
export class SprintHealthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SprintHealthError";
  }
}

// Partly finished work still counts for something, so one big task in review
// does not read as zero progress.
const WEIGHT: Record<Status, number> = { backlog: 0, todo: 0, progress: 0.4, review: 0.75, done: 1 };

function verdictFor(phase: SprintPhase, score: number | null, donePercent: number): Verdict {
  if (phase === "upcoming") return "not-started";
  if (phase === "finished") return donePercent === 100 ? "finished" : "behind";
  if (score === null) return "on-track";
  if (score >= 85) return "on-track";
  if (score >= 60) return "at-risk";
  return "behind";
}

export function computeSprintHealth(snapshot: SprintSnapshot, sprintName?: string): SprintHealth {
  if (snapshot.sprints.length === 0) {
    throw new SprintHealthError("There are no sprints yet. Create one on the Sprints screen first.");
  }

  // The model often fills the optional field with "current sprint" or "my sprint".
  // Those words mean "the one on the board", not a name to look up.
  const wanted = sprintName
    ?.toLowerCase()
    .replace(/\b(the|my|our|this|current|active|open|latest|sprint|board)\b/g, "")
    .trim();
  const sprint = wanted
    ? snapshot.sprints.find((s) => s.name.toLowerCase().includes(wanted))
    : (snapshot.sprints.find((s) => s.id === snapshot.activeSprintId) ?? snapshot.sprints[0]);
  if (!sprint) {
    const names = snapshot.sprints.map((s) => `"${s.name}"`).join(", ");
    throw new SprintHealthError(`No sprint matches "${sprintName}". Your sprints: ${names}.`);
  }

  const mine = snapshot.tasks.filter((t) => t.sprintId === sprint.id);
  if (mine.length === 0) {
    throw new SprintHealthError(`"${sprint.name}" has no tasks yet, so there is nothing to score.`);
  }

  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<Status, number>;
  for (const t of mine) counts[t.status] += 1;

  const phase = phaseOf(sprint.start, sprint.days, snapshot.today);
  const index = todayIndex(sprint.start, sprint.days, snapshot.today);
  const elapsedPercent =
    phase === "upcoming" ? 0 : phase === "finished" ? 100 : Math.round(((index + 1) / sprint.days) * 100);

  const donePercent = Math.round((counts.done / mine.length) * 100);
  const weighted = mine.reduce((n, t) => n + WEIGHT[t.status], 0) / mine.length;
  const score =
    phase === "upcoming"
      ? null
      : Math.min(100, Math.round((weighted * 100 * 100) / Math.max(elapsedPercent, 1)));

  return {
    sprint: {
      name: sprint.name,
      goal: sprint.goal,
      range: formatRange(sprint.start, sprint.days),
      phase,
      day: index >= 0 ? index + 1 : null,
      days: sprint.days,
    },
    total: mine.length,
    counts,
    donePercent,
    elapsedPercent,
    score,
    verdict: verdictFor(phase, score, donePercent),
    open: mine
      .filter((t) => t.status === "progress" || t.status === "review")
      .slice(0, OPEN_LIMIT)
      .map((t) => t.title),
  };
}
