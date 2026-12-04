"use client";

import { ArrowRight, CalendarPlus } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { Container } from "@/components/container";
import { DayTicks } from "@/components/day-ticks";
import { EmptyState, Loading } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { PhaseBadge } from "@/components/sprints/phase-badge";
import { StatusDot } from "@/components/status";
import { buttonVariants } from "@/components/ui/button";
import { SpriteFx } from "@/components/ui/sprite-fx";
import { addDays, diffDays, endDate, formatRange, phaseOf, todayIndex, toIso, weekdayShort } from "@/lib/dates";
import { greetingName } from "@/lib/profile";
import {
  sprintProgress,
  STATUS_LABEL,
  STATUSES,
  useSprintwise,
  type State,
  type Status,
  type Task,
} from "@/lib/sprintwise";

// Literal class names so Tailwind can see them.
const SEGMENT: Record<Status, string> = {
  backlog: "bg-status-backlog",
  todo: "bg-status-todo",
  progress: "bg-status-progress",
  review: "bg-status-review",
  done: "bg-status-done",
};

const card = "rounded-2xl border border-border bg-card";

// The date is read on the client only: prerendering must not bake in the day it was built.
const noopSubscribe = () => () => undefined;
// "Saturday, 5 December 2026". Built from parts so the comma is always there.
const todayLabel = () => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
      .formatToParts(new Date())
      .map((x) => [x.type, x.value]),
  );
  return `${p.weekday}, ${p.day} ${p.month} ${p.year}`;
};

/** What a signed-in member sees at "/": where the sprint stands today and what is in flight. */
export function Dashboard() {
  const auth = useAuth();
  const data = useSprintwise();
  const member = auth.status === "member" ? auth : null;
  const name = member ? greetingName(member.profile, member.email) : "";
  // They skipped onboarding (or have not finished it): a quiet nudge, not a wall.
  const incomplete = !!member && member.profile.loaded && !member.profile.preferredName;
  const title = useSyncExternalStore(noopSubscribe, todayLabel, () => "Today");

  return (
    <>
      <PageHeader
        title={title}
        description={name ? `${name}, here is where your sprint stands.` : "Here is where your sprint stands."}
        actions={
          <Link href="/sprints/new" className={buttonVariants({ variant: "outline" })}>
            <CalendarPlus aria-hidden />
            Plan a sprint
          </Link>
        }
      />
      <Container className="flex flex-col gap-4 py-5 sm:gap-5 sm:py-6">
        {incomplete && (
          <aside
            aria-label="Finish your profile"
            className={`${card} flex flex-wrap items-center gap-3 p-4`}
          >
            <p className="min-w-0 flex-1 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">Finish your profile</span> so Sprintwise and the
              assistant know what to call you.
            </p>
            <Link href="/welcome" className={buttonVariants({ size: "sm" })}>
              Set up profile
            </Link>
          </aside>
        )}
        {!data ? <Loading label="Loading your sprints…" /> : <Overview data={data} />}
        <AssistantBand />
      </Container>
    </>
  );
}

function Overview({ data }: { data: State }) {
  const today = toIso(new Date());
  const sprint = data.sprints.find((s) => s.id === data.activeSprintId) ?? data.sprints[0];

  if (!sprint) {
    return (
      <EmptyState
        title="No sprints yet"
        text="Plan your first sprint to see it here."
        action={
          <Link href="/sprints/new" className={buttonVariants({ size: "lg" })}>
            Plan a sprint
          </Link>
        }
      />
    );
  }

  const phase = phaseOf(sprint.start, sprint.days, today);
  const { done, total } = sprintProgress(data.tasks, sprint.id);
  const tasks = data.tasks.filter((t) => t.sprintId === sprint.id);
  const count = (s: Status) => tasks.filter((t) => t.status === s).length;
  const notStarted = count("backlog") + count("todo");
  const flight = tasks.filter((t) => t.status === "progress" || t.status === "review");
  const others = data.sprints.filter((s) => s.id !== sprint.id).slice(-3).reverse();

  const idx = todayIndex(sprint.start, sprint.days, today);
  const daysLeft =
    phase === "active" ? diffDays(today, endDate(sprint.start, sprint.days)) + 1 : phase === "upcoming" ? diffDays(today, sprint.start) : 0;
  const daysNote =
    phase === "active" ? `left in ${sprint.name}` : phase === "upcoming" ? "until it starts" : "sprint has finished";
  const ticks = Array.from({ length: sprint.days }, (_, i) => {
    const day = addDays(sprint.start, i);
    return sprint.days <= 7 ? weekdayShort(day) : String(Number(day.slice(8)));
  });

  const stats = [
    { label: "Done", value: done, note: `of ${total} ${total === 1 ? "task" : "tasks"}` },
    { label: "In flight", value: flight.length, note: "in progress or review" },
    { label: "Not started", value: notStarted, note: "in backlog or to do" },
    { label: phase === "upcoming" ? "Starts in" : "Days left", value: daysLeft, note: daysNote },
  ];

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <ul aria-label="Sprint numbers" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <li key={s.label} className={`${card} flex flex-col gap-1 p-4 sm:p-5`}>
            <span className="text-sm text-muted-foreground">{s.label}</span>
            <span className="font-heading text-4xl leading-none tabular-nums">{s.value}</span>
            <span className="text-sm text-muted-foreground">{s.note}</span>
          </li>
        ))}
      </ul>

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section aria-labelledby="current-heading" className={`${card} flex flex-col gap-5 p-4 sm:p-6`}>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-3">
              <h2 id="current-heading" className="text-xl">
                {sprint.name}
              </h2>
              <PhaseBadge phase={phase} />
            </div>
            <p className="text-sm text-muted-foreground tabular-nums">
              {formatRange(sprint.start, sprint.days)} · {sprint.days} days
            </p>
            {sprint.goal && <p className="pt-1 text-sm">{sprint.goal}</p>}
          </div>

          <DayTicks labels={ticks} today={idx} label={`Days of ${sprint.name}`} />

          <div className="flex flex-col gap-3 border-t border-hairline pt-5">
            <StatusBar tasks={tasks} />
            <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
              {STATUSES.map((s) => (
                <li key={s} className="flex items-center gap-2">
                  <StatusDot status={s} />
                  <span className="text-muted-foreground">{STATUS_LABEL[s]}</span>
                  <span className="font-semibold tabular-nums">{count(s)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link href="/board" className={buttonVariants()}>
              Open the board
              <ArrowRight aria-hidden />
            </Link>
            <Link href={`/sprints/${sprint.id}`} className={buttonVariants({ variant: "outline" })}>
              Sprint details
            </Link>
          </div>
        </section>

        <div className="flex flex-col gap-4 sm:gap-5">
          <section aria-labelledby="flight-heading" className={`${card} flex flex-col gap-3 p-4 sm:p-5`}>
            <h2 id="flight-heading" className="text-base">
              In flight
            </h2>
            {flight.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nothing in progress or review. Pull a task from To do on the{" "}
                <Link href="/board" className="font-semibold text-primary underline underline-offset-4">
                  board
                </Link>
                .
              </p>
            ) : (
              <ul className="flex flex-col">
                {flight.slice(0, 5).map((t) => (
                  <FlightRow key={t.id} task={t} />
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="recent-heading" className={`${card} flex flex-col gap-3 p-4 sm:p-5`}>
            <h2 id="recent-heading" className="text-base">
              Other sprints
            </h2>
            {others.length === 0 ? (
              <p className="text-sm text-muted-foreground">This is your only sprint so far.</p>
            ) : (
              <ul className="flex flex-col">
                {others.map((s) => (
                  <li key={s.id} className="border-b border-hairline last:border-b-0">
                    <Link
                      href={`/sprints/${s.id}`}
                      className="-mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-accent"
                    >
                      <span className="min-w-0 truncate text-sm font-semibold">{s.name}</span>
                      <PhaseBadge phase={phaseOf(s.start, s.days, today)} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/sprints" className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
              All sprints
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}

function FlightRow({ task }: { task: Task }) {
  return (
    <li className="flex items-center gap-3 border-b border-hairline py-2.5 last:border-b-0">
      <StatusDot status={task.status} />
      <span className="min-w-0 flex-1 break-words text-sm">{task.title}</span>
      <span className="shrink-0 text-sm text-muted-foreground">{STATUS_LABEL[task.status]}</span>
    </li>
  );
}

/** The share of tasks in each column, as one bar. The legend under it carries the numbers. */
function StatusBar({ tasks }: { tasks: Task[] }) {
  const summary = STATUSES.map((s) => `${tasks.filter((t) => t.status === s).length} ${STATUS_LABEL[s]}`).join(", ");
  return (
    <div
      role="img"
      aria-label={`Tasks by column: ${summary}`}
      className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-secondary"
    >
      {STATUSES.map((s) => {
        const n = tasks.filter((t) => t.status === s).length;
        return n ? <span key={s} className={SEGMENT[s]} style={{ flexGrow: n, flexBasis: 0 }} /> : null;
      })}
    </div>
  );
}

function AssistantBand() {
  return (
    <section
      aria-labelledby="assistant-heading"
      className="relative flex flex-wrap items-center gap-4 overflow-hidden rounded-2xl bg-primary p-5 text-primary-foreground [--ring:var(--highlight)] sm:gap-6 sm:p-6"
    >
      <SpriteFx name="slime" scale={2} className="-my-6 -ml-8 hidden sm:inline-block" />
      <div className="flex min-w-48 flex-1 flex-col gap-1">
        <h2 id="assistant-heading" className="text-lg">
          Stuck on scope?
        </h2>
        <p className="text-sm text-primary-foreground/85">
          The assistant has read your sprint. Ask it to review the week, trim the list or run a retro.
        </p>
      </div>
      <Link href="/chat" className={buttonVariants({ variant: "highlight" })}>
        Ask the assistant
      </Link>
    </section>
  );
}
