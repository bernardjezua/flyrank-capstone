import {
  ArrowRight,
  Check,
  HardDrive,
  MessagesSquare,
  Target,
  UserRound,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { Container } from "@/components/container";
import { Faq } from "@/components/faq";
import { Reveal } from "@/components/reveal";
import { SprintSheet } from "@/components/sprint-sheet";
import { buttonVariants } from "@/components/ui/button";
import { faq, reasons, stack } from "@/lib/landing";
import { cn } from "@/lib/utils";

const facts = [
  { value: "5", label: "columns", text: "Backlog, to do, in progress, review and done on one board" },
  { value: "1", label: "goal", text: "Every sprint starts with a single sentence about what it is for" },
  { value: "5–14", label: "days", text: "Pick the sprint length that fits your week" },
] as const;

const boardPoints = [
  "Move a task with one tap or from the keyboard",
  "See the days left and the progress at a glance",
  "Add, rename and clear tasks without leaving the board",
  "Works on a phone as well as a desktop",
] as const;

const reasonIcons = [UserRound, Target, HardDrive, MessagesSquare] as const;

// Search engines can show these answers directly, so they come from the same data.
const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.map(({ q, a }) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
};

/** Staggered load-in for the hero, pure CSS so it runs before hydration. */
function heroIn(delayMs: number): { className: string; style: CSSProperties } {
  return {
    className:
      "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-6 motion-safe:duration-700 [animation-fill-mode:both]",
    style: { animationDelay: `${delayMs}ms` },
  };
}

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqSchema).replace(/</g, "\\u003c"),
        }}
      />

      {/* Hero */}
      <section className="overflow-hidden bg-primary text-primary-foreground [--ring:var(--highlight)]">
        <Container className="grid items-center gap-12 py-14 sm:py-16 lg:grid-cols-[5fr_6fr] lg:gap-14 lg:py-20">
          <div className="flex flex-col gap-6">
            <h1
              className={cn("text-5xl leading-[1.05] sm:text-6xl", heroIn(0).className)}
              style={heroIn(0).style}
            >
              Plan the sprint.{" "}
              <span className="text-highlight">Track the week.</span>
            </h1>
            <p
              className={cn("max-w-prose text-lg text-primary-foreground/90", heroIn(120).className)}
              style={heroIn(120).style}
            >
              Sprintwise keeps one sprint in view: the goal, the days left and
              every task, from backlog to done. Ask the built-in coach when you
              are stuck on scope.
            </p>
            <div
              className={cn("flex flex-wrap gap-3", heroIn(240).className)}
              style={heroIn(240).style}
            >
              <Link href="/chat" className={buttonVariants({ variant: "highlight", size: "lg" })}>
                Try the demo
              </Link>
              <Link href="/board" className={buttonVariants({ variant: "outline-dark", size: "lg" })}>
                Open the board
              </Link>
            </div>
            <p
              className={cn("text-sm text-primary-foreground/80", heroIn(340).className)}
              style={heroIn(340).style}
            >
              No sign-up. Your sprints stay in your browser
            </p>
          </div>

          <div className="relative">
            <div
              className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 motion-safe:duration-1000 [animation-fill-mode:both]"
              style={{ animationDelay: "200ms" }}
            >
              <Image
                src="/images/hero-phone-board.webp"
                alt="A person checking a month calendar on their phone with a project board open on a laptop behind it"
                width={1600}
                height={844}
                priority
                sizes="(min-width: 1024px) 560px, 100vw"
                className="aspect-[4/3] w-full rounded-3xl object-cover shadow-xl"
              />
            </div>
            <div
              className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-left-8 motion-safe:duration-700 [animation-fill-mode:both] lg:absolute lg:-bottom-10 lg:-left-10 lg:w-80"
              style={{ animationDelay: "600ms" }}
            >
              <SprintSheet rows={3} className="mt-4 lg:mt-0" />
            </div>
          </div>
        </Container>
      </section>

      {/* Facts */}
      <section aria-label="At a glance" className="border-b border-hairline bg-card">
        <Container className="grid gap-8 py-10 sm:grid-cols-3 lg:pt-16">
          {facts.map(({ value, label, text }, i) => (
            <Reveal key={label} delay={i * 100} className="flex flex-col gap-1">
              <p className="font-heading text-5xl font-semibold text-primary tabular-nums">
                {value}
                <span className="ml-2 text-2xl text-foreground">{label}</span>
              </p>
              <p className="text-muted-foreground">{text}</p>
            </Reveal>
          ))}
        </Container>
      </section>

      {/* Why Sprintwise */}
      <section aria-labelledby="why-heading" className="py-16 sm:py-24">
        <Container className="flex flex-col gap-10">
          <Reveal className="flex max-w-2xl flex-col gap-3">
            <h2 id="why-heading" className="text-4xl sm:text-5xl">
              Why Sprintwise?
            </h2>
            <p className="text-lg text-muted-foreground">
              Most trackers are built for teams and grow into projects. This one
              stays small on purpose.
            </p>
          </Reveal>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {reasons.map(({ title, text }, i) => {
              const Icon = reasonIcons[i];
              return (
                <li key={title} className="flex">
                  <Reveal delay={i * 90} variant="scale" className="flex w-full">
                    <div className="flex w-full flex-col gap-4 rounded-2xl border border-border bg-card p-6 transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lg">
                      <span className="flex size-12 items-center justify-center rounded-full bg-highlight text-highlight-foreground">
                        <Icon aria-hidden className="size-6" />
                      </span>
                      <h3 className="text-xl">{title}</h3>
                      <p className="text-muted-foreground">{text}</p>
                    </div>
                  </Reveal>
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      {/* How it works */}
      <section aria-labelledby="how-heading" className="bg-card py-16 sm:py-24">
        <Container className="flex flex-col gap-16 sm:gap-24">
          <Reveal className="flex max-w-2xl flex-col gap-3">
            <h2 id="how-heading" className="text-4xl sm:text-5xl">
              One sprint, three moves
            </h2>
            <p className="text-lg text-muted-foreground">
              Short sprints work when the loop is short too. Sprintwise is built
              around plan, track and review.
            </p>
          </Reveal>

          <Step
            n={1}
            title="Plan"
            text="Name the sprint, set its dates and write one goal. Dump every idea on the wall first, then keep only what fits in the days you have."
            href="/sprints/new"
            cta="Plan a sprint"
            media={
              <Photo
                src="/images/wall-stickies.webp"
                alt="Five colleagues standing at a wall covered in sticky notes and sketches, one reaching up to add a note"
                width={1400}
                height={781}
              />
            }
          />
          <Step
            flip
            n={2}
            title="Track"
            text="Move each task from backlog to done as the week goes. The day ticks and the progress bar show how much is left without opening a report."
            href="/board"
            cta="Open the board"
            media={
              <div className="rounded-3xl bg-secondary p-5 sm:p-8">
                <Image
                  src="/images/board-team.webp"
                  alt="Illustration of three people arranging sticky notes across the columns of a project board"
                  width={1116}
                  height={621}
                  sizes="(min-width: 1024px) 480px, 100vw"
                  className="h-auto w-full"
                />
              </div>
            }
          />
          <Step
            n={3}
            title="Review"
            text="Close the sprint with a short retro, then carry what is unfinished into the next one. Talking it through beats staring at a chart."
            href="/sprints"
            cta="See your sprints"
            media={
              <Photo
                src="/images/tablet-talk.webp"
                alt="Two colleagues talking over a tablet and laptop at a white table"
                width={1400}
                height={934}
              />
            }
          />
        </Container>
      </section>

      {/* The board */}
      <section aria-labelledby="board-heading" className="bg-highlight/25 py-16 sm:py-24">
        <Container className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <Reveal variant="left">
            <Image
              src="/images/board-hands.webp"
              alt="Illustration of four hands placing and pointing at sticky notes on a project board"
              width={1216}
              height={784}
              sizes="(min-width: 1024px) 560px, 100vw"
              className="h-auto w-full"
            />
          </Reveal>
          <Reveal variant="right" className="flex flex-col gap-6">
            <h2 id="board-heading" className="text-4xl sm:text-5xl">
              A board that fits the week
            </h2>
            <p className="text-lg text-muted-foreground">
              Five columns, one sprint at a time. No swimlanes, no filters, no
              setup before you can start moving work.
            </p>
            <ul className="flex flex-col gap-3">
              {boardPoints.map((point) => (
                <li key={point} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check aria-hidden className="size-4" />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
            <div>
              <Link href="/board" className={buttonVariants({ size: "lg" })}>
                Open the board
              </Link>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* Coach */}
      <section
        aria-labelledby="coach-heading"
        className="overflow-hidden bg-primary py-16 text-primary-foreground [--ring:var(--highlight)] sm:py-24"
      >
        <Container className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <Reveal variant="left" className="flex flex-col gap-6">
            <h2 id="coach-heading" className="text-4xl sm:text-5xl">
              Stuck on scope? Ask the coach
            </h2>
            <p className="text-lg text-primary-foreground/90">
              Describe the work and get a plan you can edit: what fits in five
              days, how to split a vague task, what to ask in the retro.
            </p>
            <figure
              aria-label="Example conversation"
              className="flex flex-col gap-3 rounded-2xl bg-primary-foreground/10 p-4 sm:p-5"
            >
              <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-highlight px-4 py-2 text-highlight-foreground">
                Help me scope a one-week sprint
              </p>
              <p className="max-w-[92%] rounded-2xl rounded-bl-md bg-card px-4 py-3 text-card-foreground">
                Start with one goal for the week, then list everything you want
                done. Keep roughly 60% of your hours for it and park the rest in
                the backlog.
              </p>
              <figcaption className="text-sm text-primary-foreground/80">
                Example reply
              </figcaption>
            </figure>
            <div>
              <Link href="/chat" className={buttonVariants({ variant: "highlight", size: "lg" })}>
                Try the demo
                <ArrowRight aria-hidden />
              </Link>
            </div>
          </Reveal>
          <Reveal variant="right">
            <div className="rounded-3xl bg-card p-5 sm:p-8">
              <Image
                src="/images/team-idea.webp"
                alt="Illustration of three colleagues around a table with a light bulb above them"
                width={854}
                height={696}
                sizes="(min-width: 1024px) 480px, 100vw"
                className="h-auto w-full"
              />
            </div>
          </Reveal>
        </Container>
      </section>

      {/* Stack */}
      <section aria-labelledby="stack-heading" className="py-16 sm:py-24">
        <Container className="flex flex-col gap-10">
          <Reveal className="flex max-w-2xl flex-col gap-3">
            <h2 id="stack-heading" className="text-4xl sm:text-5xl">
              Our stack
            </h2>
            <p className="text-lg text-muted-foreground">
              Sprintwise is built with current, well-supported tools, so it
              stays fast and easy to change.
            </p>
          </Reveal>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {stack.map(({ mark, name, role }, i) => (
              <li key={name} className="flex">
                <Reveal delay={(i % 5) * 70} variant="scale" className="flex w-full">
                  <div className="flex w-full flex-col gap-3 rounded-2xl border border-border bg-card p-4 transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lg">
                    <span
                      aria-hidden
                      className="flex size-11 items-center justify-center rounded-xl bg-primary font-heading text-lg font-semibold text-primary-foreground"
                    >
                      {mark}
                    </span>
                    <div>
                      <p className="font-heading text-lg font-semibold">{name}</p>
                      <p className="text-sm text-muted-foreground">{role}</p>
                    </div>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Gallery */}
      <section aria-labelledby="gallery-heading" className="bg-card py-16 sm:py-24">
        <Container className="flex flex-col gap-10">
          <Reveal>
            <h2 id="gallery-heading" className="max-w-2xl text-4xl sm:text-5xl">
              From sticky note to shipped
            </h2>
          </Reveal>
          <div className="grid gap-6 md:grid-cols-2">
            <Reveal variant="left">
              <figure className="flex flex-col gap-3">
                <Photo
                  src="/images/glass-hand.webp"
                  alt="A hand peeling a yellow sticky note off a glass wall in a meeting room"
                  width={1400}
                  height={781}
                />
                <figcaption>
                  <span className="font-heading text-xl font-semibold">Capture it.</span>{" "}
                  <span className="text-muted-foreground">
                    Every idea starts as a note. Write it down before it escapes.
                  </span>
                </figcaption>
              </figure>
            </Reveal>
            <Reveal variant="right" delay={120}>
              <figure className="flex flex-col gap-3">
                <Photo
                  src="/images/glass-grid.webp"
                  alt="A hand placing a pink sticky note into a grid of colorful notes on a glass wall"
                  width={1400}
                  height={782}
                />
                <figcaption>
                  <span className="font-heading text-xl font-semibold">Group it.</span>{" "}
                  <span className="text-muted-foreground">
                    Sort the notes into columns and the sprint starts to take shape.
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq-heading" className="py-16 sm:py-24">
        <Container className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <Reveal className="flex flex-col gap-3 lg:sticky lg:top-8 lg:self-start">
            <h2 id="faq-heading" className="text-4xl sm:text-5xl">
              Questions, answered
            </h2>
            <p className="text-lg text-muted-foreground">
              Anything missing? The sprint coach can answer planning questions
              too.
            </p>
            <div>
              <Link href="/chat" className={buttonVariants({ variant: "outline", size: "lg" })}>
                Ask the coach
                <ArrowRight aria-hidden />
              </Link>
            </div>
          </Reveal>
          <Reveal delay={100}>
            <Faq />
          </Reveal>
        </Container>
      </section>

      {/* Closing call to action */}
      <section
        aria-labelledby="cta-heading"
        className="relative isolate overflow-hidden text-primary-foreground [--ring:var(--highlight)]"
      >
        <Image
          src="/images/table-top.webp"
          alt=""
          fill
          sizes="100vw"
          className="-z-20 object-cover"
        />
        <div aria-hidden className="absolute inset-0 -z-10 bg-primary/90" />
        <Container className="py-20 sm:py-28">
          <Reveal className="flex flex-col items-start gap-6 sm:items-center sm:text-center">
            <h2 id="cta-heading" className="max-w-2xl text-4xl sm:text-5xl">
              Start your first sprint today
            </h2>
            <p className="max-w-xl text-lg text-primary-foreground/90">
              Plan it in a minute, then try the coach if you want a second
              opinion.
            </p>
            <div className="flex flex-wrap gap-3 sm:justify-center">
              <Link href="/sprints/new" className={buttonVariants({ variant: "highlight", size: "lg" })}>
                Plan a sprint
              </Link>
              <Link href="/chat" className={buttonVariants({ variant: "outline-dark", size: "lg" })}>
                Try the demo
              </Link>
            </div>
          </Reveal>
        </Container>
      </section>
    </>
  );
}

/** A photo that zooms slowly on hover inside a rounded frame. */
function Photo({
  src,
  alt,
  width,
  height,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
}) {
  return (
    <div className="group overflow-hidden rounded-3xl shadow-lg">
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes="(min-width: 1024px) 560px, 100vw"
        className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-105"
      />
    </div>
  );
}

function Step({
  n,
  title,
  text,
  href,
  cta,
  media,
  flip = false,
}: {
  n: number;
  title: string;
  text: string;
  href: string;
  cta: string;
  media: ReactNode;
  flip?: boolean;
}) {
  return (
    <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
      <Reveal
        variant={flip ? "right" : "left"}
        className={cn("flex flex-col gap-4", flip && "lg:order-2")}
      >
        <span
          aria-hidden
          className="flex size-12 items-center justify-center rounded-full bg-highlight font-heading text-xl font-semibold text-highlight-foreground"
        >
          {n}
        </span>
        <h3 className="text-3xl sm:text-4xl">{title}</h3>
        <p className="max-w-prose text-lg text-muted-foreground">{text}</p>
        <div>
          <Link href={href} className={buttonVariants({ variant: "outline", size: "lg" })}>
            {cta}
            <ArrowRight aria-hidden />
          </Link>
        </div>
      </Reveal>
      <Reveal variant={flip ? "left" : "right"} delay={120} className={cn(flip && "lg:order-1")}>
        {media}
      </Reveal>
    </div>
  );
}
