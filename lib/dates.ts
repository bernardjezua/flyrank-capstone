/**
 * Sprint dates are plain calendar days stored as "YYYY-MM-DD" in local time.
 * Avoiding Date-with-timezone keeps "today" and "last day" stable for the user.
 */

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value: string): boolean {
  if (!ISO.test(value)) return false;
  const d = parseIso(value);
  return toIso(d) === value;
}

export function parseIso(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function toIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(iso: string, days: number): string {
  const d = parseIso(iso);
  d.setDate(d.getDate() + days);
  return toIso(d);
}

/** The last day of a sprint. A 5-day sprint starting Monday ends Friday. */
export function endDate(start: string, days: number): string {
  return addDays(start, days - 1);
}

/** Whole days from `a` to `b` (negative when b is earlier). */
export function diffDays(a: string, b: string): number {
  const ms = parseIso(b).getTime() - parseIso(a).getTime();
  return Math.round(ms / 86_400_000);
}

export function mondayOf(iso: string): string {
  const d = parseIso(iso);
  const back = (d.getDay() + 6) % 7;
  return addDays(iso, -back);
}

const dayMonth = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});
const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short" });

/** "30 Nov to 4 Dec" */
export function formatRange(start: string, days: number): string {
  return `${dayMonth.format(parseIso(start))} to ${dayMonth.format(parseIso(endDate(start, days)))}`;
}

export function formatDay(iso: string): string {
  return `${weekday.format(parseIso(iso))} ${dayMonth.format(parseIso(iso))}`;
}

export function weekdayShort(iso: string): string {
  return weekday.format(parseIso(iso));
}

export type SprintPhase = "upcoming" | "active" | "finished";

export function phaseOf(start: string, days: number, today: string): SprintPhase {
  if (diffDays(today, start) > 0) return "upcoming";
  if (diffDays(endDate(start, days), today) > 0) return "finished";
  return "active";
}

/** Zero-based index of today inside the sprint, or -1 when today is outside it. */
export function todayIndex(start: string, days: number, today: string): number {
  const i = diffDays(start, today);
  return i >= 0 && i < days ? i : -1;
}
