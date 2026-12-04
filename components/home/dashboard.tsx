"use client";

import { ArrowRight, CalendarPlus, KanbanSquare, MessagesSquare } from "lucide-react";
import Link from "next/link";

import { useAuth } from "@/components/auth/auth-provider";
import { Container } from "@/components/container";
import { EmptyState, Loading } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { ProgressBar } from "@/components/progress-bar";
import { PhaseBadge } from "@/components/sprints/phase-badge";
import { StatusDot } from "@/components/status";
import { buttonVariants } from "@/components/ui/button";
import { formatRange, phaseOf, toIso } from "@/lib/dates";
import { greetingName } from "@/lib/profile";
import {
  sprintProgress,
  STATUS_LABEL,
  STATUSES,
  useSprintwise,
  type State,
} from "@/lib/sprintwise";
import { cn } from "@/lib/utils";

const shortcuts = [
  { href: "/board", label: "Open the board", text: "Move tasks across the five columns", icon: KanbanSquare },
  { href: "/sprints/new", label: "Plan a sprint", text: "Set a goal, dates and length", icon: CalendarPlus },
  { href: "/chat", label: "Ask the assistant", text: "Review, plan or run a retro", icon: MessagesSquare },
] as const;

/** What a signed-in member sees at "/": their sprint at a glance and where to go next. */
export function Dashboard() {
  const auth = useAuth();
  const data = useSprintwise();
  const member = auth.status === "member" ? auth : null;
  const name = member ? greetingName(member.profile, member.email) : "";
  // They skipped onboarding (or have not finished it): a gentle nudge, not a wall.
  const incomplete = !!member && member.profile.loaded && !member.profile.preferredName;

  return (
    <>
      <PageHeader
        title={name ? `Welcome back, ${name}` : "Welcome back"}
        description="Your sprints, saved to your account."
      />
      <Container className="flex flex-col gap-5 py-5">
        {incomplete && (
          <aside
            aria-label="Finish your profile"
            className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4"
          >
            <p className="flex-1 text-sm">
              <span className="font-semibold">Finish your profile.</span> Add your name and a picture so
              Sprintwise and the assistant can greet you properly.
            </p>
            <Link href="/welcome" className={buttonVariants({ size: "sm" })}>
              Set up profile
            </Link>
          </aside>
        )}
        {!data ? <Loading label="Loading your sprints…" /> : <Overview data={data} />}

        <section aria-labelledby="shortcuts-heading" className="flex flex-col gap-3">
          <h2 id="shortcuts-heading" className="text-lg">
            Jump back in
          </h2>
          <ul className="grid gap-3 sm:grid-cols-3">
            {shortcuts.map(({ href, label, text, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="flex h-full items-start gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:bg-accent"
                >
                  <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
                  <span className="flex flex-col gap-0.5">
                    <span className="font-semibold">{label}</span>
                    <span className="text-sm text-muted-foreground">{text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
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

  const { done, total, percent } = sprintProgress(data.tasks, sprint.id);
  const inSprint = data.tasks.filter((t) => t.sprintId === sprint.id);
  const others = data.sprints.filter((s) => s.id !== sprint.id).slice(-3).reverse();

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <section
        aria-labelledby="current-heading"
        className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="current-heading" className="text-xl">
            {sprint.name}
          </h2>
          <PhaseBadge phase={phaseOf(sprint.start, sprint.days, today)} />
        </div>
        <p className="text-sm text-muted-foreground">
          {formatRange(sprint.start, sprint.days)}
          {sprint.goal && <> · {sprint.goal}</>}
        </p>
        <div className="flex flex-col gap-2">
          <ProgressBar value={percent} label={`${sprint.name} progress`} />
          <p className="text-sm">
            {done} of {total} tasks done ({percent}%)
          </p>
        </div>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {STATUSES.map((status) => (
            <li key={status} className="flex flex-col gap-1 rounded-xl bg-muted p-3">
              <span className="flex items-center gap-2 text-xs font-semibold">
                <StatusDot status={status} />
                {STATUS_LABEL[status]}
              </span>
              <span className="font-heading text-2xl tabular-nums">
                {inSprint.filter((t) => t.status === status).length}
              </span>
            </li>
          ))}
        </ul>
        <div>
          <Link href="/board" className={buttonVariants()}>
            Open the board
            <ArrowRight aria-hidden />
          </Link>
        </div>
      </section>

      <section
        aria-labelledby="recent-heading"
        className={cn("flex flex-col gap-3 rounded-2xl border border-hairline bg-card p-4 sm:p-5")}
      >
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
                  className="flex items-center justify-between gap-3 py-2.5 hover:underline"
                >
                  <span className="min-w-0 truncate font-semibold">{s.name}</span>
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
  );
}
