import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Chat } from "@/components/chat/chat";
import { SprintSheet } from "@/components/sprint-sheet";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const steps = [
  {
    title: "Plan",
    text: "Name the sprint, set its dates and write one goal. Everything else hangs off that sentence.",
  },
  {
    title: "Track",
    text: "Move each task from backlog to done. The week's ticks show how many days are left.",
  },
  {
    title: "Review",
    text: "Close the sprint with a short retro, then carry what is unfinished into the next one.",
  },
] as const;

const coachUses = [
  {
    title: "Scope the week",
    text: "Describe the work and get a realistic list of what fits in five days.",
  },
  {
    title: "Break down a task",
    text: "Turn a vague item like “launch a landing page” into steps you can finish in a day.",
  },
  {
    title: "Run the retro",
    text: "Get a short template and questions that keep the review honest.",
  },
] as const;

const screens = [
  { href: "/board", title: "Board", text: "Move tasks through the sprint" },
  { href: "/sprints", title: "Sprints", text: "Browse every sprint" },
  { href: "/sprints/new", title: "New sprint", text: "Plan the next one" },
  { href: "/chat", title: "Sprint coach", text: "The demo above, full screen" },
  { href: "/settings", title: "Settings", text: "Sprint length and preferences" },
  { href: "/health", title: "Health check", text: "Verify the deployment" },
] as const;

export default function Home() {
  return (
    <div className="flex flex-col gap-20 sm:gap-24">
      <section className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[5fr_6fr] lg:gap-14">
        <div className="flex flex-col gap-6 lg:pt-8">
          <h1 className="text-4xl leading-[1.1] sm:text-5xl lg:text-6xl">
            Plan the sprint. Track the week
          </h1>
          <p className="max-w-prose text-lg text-muted-foreground">
            Sprintwise keeps one sprint in view: the goal, the days left and
            every task, from backlog to done. Try the sprint coach on the
            right and see how it thinks.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="#demo"
              className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-base")}
            >
              Try the demo
            </Link>
            <Link
              href="/sprints/new"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-11 px-5 text-base",
              )}
            >
              Plan a sprint
            </Link>
          </div>
          <p className="text-sm text-muted-foreground">
            No sign-up. Replies are generated live by Gemini
          </p>
        </div>

        <div id="demo" className="scroll-mt-6">
          <h2 className="sr-only">Try the sprint coach</h2>
          <Chat className="h-[34rem] max-w-none" />
        </div>
      </section>

      <section
        aria-labelledby="how-heading"
        className="grid grid-cols-1 items-center gap-10 rounded-3xl bg-muted p-6 sm:p-10 lg:grid-cols-[5fr_4fr] lg:gap-14 lg:p-14"
      >
        <div className="flex flex-col gap-8">
          <h2 id="how-heading" className="text-3xl sm:text-4xl">
            One sprint, three moves
          </h2>
          <ol className="flex flex-col">
            {steps.map(({ title, text }, i) => (
              <li
                key={title}
                className="grid grid-cols-[3rem_minmax(0,1fr)] gap-4 border-t border-hairline py-5 first:border-t-0 first:pt-0"
              >
                <span
                  aria-hidden
                  className="font-heading text-4xl leading-none text-primary tabular-nums"
                >
                  {i + 1}
                </span>
                <div className="flex flex-col gap-1">
                  <h3 className="text-xl">{title}</h3>
                  <p className="text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="text-sm text-muted-foreground">
            The coach is live today. The board and sprint screens are next
          </p>
        </div>
        <SprintSheet />
      </section>

      <section aria-labelledby="coach-heading" className="flex flex-col gap-8">
        <div className="flex max-w-2xl flex-col gap-3">
          <h2 id="coach-heading" className="text-3xl sm:text-4xl">
            What to ask the coach
          </h2>
          <p className="text-lg text-muted-foreground">
            It knows sprints, not your calendar. Give it the work and it gives
            you a plan you can edit
          </p>
        </div>
        <ul className="grid grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-3">
          {coachUses.map(({ title, text }) => (
            <li key={title} className="flex flex-col gap-2 border-t border-border pt-4">
              <h3 className="text-xl">{title}</h3>
              <p className="text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="screens-heading" className="max-w-3xl">
        <h2 id="screens-heading" className="text-2xl">
          Everywhere you can go
        </h2>
        <ul className="mt-4 border-t border-hairline">
          {screens.map(({ href, title, text }) => (
            <li key={href} className="border-b border-hairline">
              <Link
                href={href}
                className="group flex min-h-14 items-center gap-4 py-3 transition-colors hover:bg-accent sm:px-2"
              >
                <span className="w-32 shrink-0 font-medium sm:w-40">{title}</span>
                <span className="flex-1 text-muted-foreground">{text}</span>
                <ArrowRight
                  aria-hidden
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="cta-heading"
        className="flex flex-col items-start gap-5 border-t border-hairline pt-12"
      >
        <h2 id="cta-heading" className="max-w-xl text-3xl sm:text-4xl">
          Start with one question about your week
        </h2>
        <Link
          href="#demo"
          className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-base")}
        >
          Try the demo
        </Link>
      </section>
    </div>
  );
}
