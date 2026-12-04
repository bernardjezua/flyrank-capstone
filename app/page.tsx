import {
  ArrowRight,
  Check,
  HardDrive,
  MessagesSquare,
  Smartphone,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { Container } from "@/components/container";
import { Faq } from "@/components/faq";
import { CountUp } from "@/components/landing/count-up";
import { LiveBoardDemo } from "@/components/landing/live-board-demo";
import { LogoMarquee } from "@/components/landing/logo-marquee";
import { Reveal } from "@/components/reveal";
import { SpriteFx } from "@/components/ui/sprite-fx";
import { SprintSheet } from "@/components/sprint-sheet";
import { StatusDot } from "@/components/status";
import { buttonVariants } from "@/components/ui/button";
import { faq } from "@/lib/landing";
import { STATUS_LABEL, STATUSES } from "@/lib/sprint-data";
import { cn } from "@/lib/utils";

const facts = [
  { value: 5, label: "columns", text: "From backlog to done, all on one board" },
  { value: 1, label: "goal per sprint", text: "A single sentence keeps the week honest" },
  { value: 5, label: "free assistant messages", text: "Try it first, then sign in with an email" },
] as const;

const included = [
  "Unlimited sprints and tasks",
  "The five-column board",
  "Day-by-day sprint schedule",
  "The AI sprint assistant",
  "Saved to your account, on any device you use",
] as const;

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

/** Staggered load-in for the hero. Pure CSS, so it runs before hydration. */
function heroIn(delayMs: number): { className: string; style: CSSProperties } {
  return {
    className:
      "motion-fade animate-in fade-in-0 motion-safe:slide-in-from-bottom-6 duration-700 [animation-fill-mode:both]",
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

      {/* Hero: a bold promise beside a photo of the work, then the playable board */}
      <section className="relative">
        <div className="bg-primary pt-12 pb-44 text-primary-foreground [--ring:var(--highlight)] sm:pt-16 sm:pb-52">
          <Container className="grid items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
            <div className="flex flex-col items-start gap-6">
              <p
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border border-primary-foreground/30 px-4 py-1.5 text-sm font-medium",
                  heroIn(0).className,
                )}
                style={heroIn(0).style}
              >
                <span aria-hidden className="size-2 rounded-full bg-highlight" />
                Free to try. No card needed
              </p>
              <h1
                className={cn("max-w-3xl text-4xl leading-[1.08] text-balance sm:text-5xl lg:text-6xl", heroIn(100).className)}
                style={heroIn(100).style}
              >
                Plan the sprint.{" "}
                <span className="text-highlight">Track the week.</span>
              </h1>
              <p
                className={cn("max-w-xl text-lg text-primary-foreground/90", heroIn(200).className)}
                style={heroIn(200).style}
              >
                Sprintwise is a calm sprint board for one person. Set a goal, move
                every task from backlog to done, and ask the built-in assistant when
                you are stuck on scope.
              </p>
              <div
                className={cn("flex flex-wrap gap-3", heroIn(300).className)}
                style={heroIn(300).style}
              >
                <Link href="/chat" className={buttonVariants({ variant: "highlight", size: "lg" })}>
                  Try the demo
                </Link>
                <Link href="/sprints/new" className={buttonVariants({ variant: "outline-dark", size: "lg" })}>
                  Plan a sprint
                </Link>
              </div>
              <ul
                className={cn(
                  "flex flex-wrap gap-x-6 gap-y-2 text-sm text-primary-foreground/85",
                  heroIn(400).className,
                )}
                style={heroIn(400).style}
              >
                {["Works on your phone", "Free to try", "Keyboard friendly"].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <Check aria-hidden className="size-4 text-highlight" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>

            <div className={cn("relative", heroIn(250).className)} style={heroIn(250).style}>
              <SpriteFx name="slime" scale={2} className="absolute -bottom-10 -left-6 z-10 hidden sm:block" />
              <Image
                src="/images/hero-multiscreen.webp"
                alt="A person at a desk working across three screens: a project board and two calendars"
                width={1800}
                height={949}
                priority
                sizes="(min-width: 1024px) 560px, 100vw"
                className="aspect-[4/3] w-full rounded-3xl object-cover object-[78%_center] shadow-2xl ring-1 ring-primary-foreground/20"
              />
            </div>
          </Container>
        </div>

        <Container className="relative z-10 -mt-36 sm:-mt-44">
          <div className={heroIn(500).className} style={heroIn(500).style}>
            <LiveBoardDemo />
          </div>
        </Container>
      </section>

      {/* Our stack: logos on a slow strip */}
      <section aria-labelledby="stack-heading" className="pt-16 pb-4 sm:pt-24">
        <Container className="flex flex-col items-center gap-8 text-center">
          <Reveal>
            <h2 id="stack-heading" className="text-2xl sm:text-3xl">
              Our stack
            </h2>
            <p className="mt-2 text-muted-foreground">
              Built with current, well-supported tools, so it stays fast and
              easy to change
            </p>
          </Reveal>
        </Container>
        <Reveal className="mt-8">
          <LogoMarquee />
        </Reveal>
      </section>

      {/* Facts */}
      <section aria-label="At a glance" className="py-16 sm:py-20">
        <Container className="grid gap-8 text-center sm:grid-cols-3">
          {facts.map(({ value, label, text }, i) => (
            <Reveal key={label} delay={i * 100} className="flex flex-col items-center gap-1">
              <p className="font-heading text-5xl font-semibold text-primary tabular-nums">
                <CountUp to={value} />
              </p>
              <p className="text-lg font-semibold">{label}</p>
              <p className="max-w-xs text-muted-foreground">{text}</p>
            </Reveal>
          ))}
        </Container>
      </section>

      {/* Why Sprintwise: bento */}
      <section aria-labelledby="why-heading" className="pb-16 sm:pb-24">
        <Container className="flex flex-col gap-10">
          <Reveal className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
            <h2 id="why-heading" className="text-3xl sm:text-4xl">
              Why Sprintwise?
            </h2>
            <p className="text-lg text-muted-foreground">
              Most trackers are built for teams and grow into projects. This one
              stays small on purpose, so planning takes minutes, not meetings.
            </p>
          </Reveal>

          <div className="grid gap-5 lg:grid-cols-6">
            <Reveal variant="scale" className="flex lg:col-span-4">
              <div className="grid w-full items-center gap-6 rounded-3xl border border-border bg-card p-6 transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-8 md:grid-cols-2">
                <div className="flex flex-col gap-3">
                  <h3 className="text-2xl">See the whole week at a glance</h3>
                  <p className="text-muted-foreground">
                    One tick per day, today highlighted, and a progress bar that
                    fills as work reaches done. No report to open.
                  </p>
                </div>
                <SprintSheet rows={3} className="shadow-lg" />
              </div>
            </Reveal>

            <Reveal variant="scale" delay={90} className="flex lg:col-span-2">
              <div className="flex w-full flex-col overflow-hidden rounded-3xl border border-border bg-card transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-xl">
                <Image
                  src="/images/hero-phone-board.webp"
                  alt="A person checking a month calendar on their phone with a project board open on a laptop behind it"
                  width={1600}
                  height={844}
                  sizes="(min-width: 1024px) 380px, 100vw"
                  className="aspect-[16/10] w-full object-cover"
                />
                <div className="flex flex-col gap-2 p-6">
                  <h3 className="flex items-center gap-2 text-xl">
                    <Smartphone aria-hidden className="size-5 text-primary" />
                    Works on your phone
                  </h3>
                  <p className="text-muted-foreground">
                    Built from 360 pixels up, with big tap targets.
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal variant="scale" delay={60} className="flex lg:col-span-2">
              <div className="flex w-full flex-col gap-4 rounded-3xl bg-primary p-6 text-primary-foreground transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-xl">
                <MessagesSquare aria-hidden className="size-7 text-highlight" />
                <h3 className="text-xl">An assistant when you want one</h3>
                <p className="rounded-2xl bg-primary-foreground/10 p-4 text-primary-foreground/95">
                  &ldquo;Keep roughly 60% of your hours for the goal and park the
                  rest in the backlog.&rdquo;
                </p>
              </div>
            </Reveal>

            <Reveal variant="scale" delay={120} className="flex lg:col-span-2">
              <div className="flex w-full flex-col gap-4 rounded-3xl border border-border bg-card p-6 transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-xl">
                <HardDrive aria-hidden className="size-7 text-primary" />
                <h3 className="text-xl">Your data stays with you</h3>
                <p className="text-muted-foreground">
                  Try it with no account. Sign in with an email link and your sprints
                  are saved to you, and the assistant only sees them if you allow it.
                </p>
              </div>
            </Reveal>

            <Reveal variant="scale" delay={180} className="flex lg:col-span-2">
              <div className="flex w-full flex-col gap-4 rounded-3xl border border-border bg-card p-6 transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-xl">
                <h3 className="text-xl">Five columns, no setup</h3>
                <ul className="flex flex-wrap gap-2">
                  {STATUSES.map((s) => (
                    <li
                      key={s}
                      className="flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-sm font-medium"
                    >
                      <StatusDot status={s} />
                      {STATUS_LABEL[s]}
                    </li>
                  ))}
                </ul>
                <p className="text-muted-foreground">
                  No swimlanes, no filters, nothing to configure first.
                </p>
              </div>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* How it works */}
      <section aria-labelledby="how-heading" className="bg-card py-16 sm:py-24">
        <Container className="flex flex-col gap-16 sm:gap-24">
          <Reveal className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
            <h2 id="how-heading" className="text-3xl sm:text-4xl">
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
              <Image
                src="/images/board-team.webp"
                alt="Illustration of three people arranging sticky notes across the columns of a project board"
                width={1116}
                height={621}
                sizes="(min-width: 1024px) 640px, 100vw"
                className="h-auto w-full max-w-none lg:-ml-12 lg:w-[calc(100%+3rem)]"
              />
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

      {/* Gallery */}
      <section aria-labelledby="gallery-heading" className="py-16 sm:py-24">
        <Container className="flex flex-col gap-10">
          <Reveal className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
            <h2 id="gallery-heading" className="text-3xl sm:text-4xl">
              From sticky note to shipped
            </h2>
            <p className="text-lg text-muted-foreground">
              Every sprint starts as a pile of ideas. Sprintwise is where they
              become a plan you can finish.
            </p>
          </Reveal>
          <div className="grid auto-rows-[13rem] gap-4 md:auto-rows-[14rem] md:grid-cols-4">
            <GalleryTile
              className="md:col-span-2 md:row-span-2"
              src="/images/kanban-office.webp"
              alt="Two colleagues moving sticky notes across the columns of a physical task board"
              caption="Move it forward"
            />
            <GalleryTile
              className="md:col-span-2"
              delay={100}
              src="/images/team-laughing.webp"
              alt="A team laughing together around a table with laptops during a planning meeting"
              caption="Talk it through"
            />
            <GalleryTile
              delay={160}
              src="/images/glass-hand.webp"
              alt="A hand peeling a yellow sticky note off a glass wall in a meeting room"
              caption="Capture it"
            />
            <GalleryTile
              delay={220}
              src="/images/glass-grid.webp"
              alt="A hand placing a pink sticky note into a grid of colorful notes on a glass wall"
              caption="Group it"
            />
          </div>
        </Container>
      </section>

      {/* Who it is for */}
      <section aria-labelledby="who-heading" className="bg-card py-16 sm:py-24">
        <Container className="flex flex-col gap-10">
          <Reveal className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
            <h2 id="who-heading" className="text-3xl sm:text-4xl">
              Made for people who plan their own week
            </h2>
            <p className="text-lg text-muted-foreground">
              If you decide what to work on and when, Sprintwise fits.
            </p>
          </Reveal>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                src: "/images/hands-flowchart.webp",
                alt: "Hands arranging sticky notes on a hand-drawn flowchart across a wooden table",
                width: 1400,
                height: 788,
                title: "Students and builders",
                text: "Cut a big project into weekly sprints and always know what comes next.",
              },
              {
                src: "/images/stairs-talk.webp",
                alt: "Two colleagues talking on a staircase, one holding a laptop",
                width: 1400,
                height: 934,
                title: "Freelancers",
                text: "Turn client asks into a short list you can finish by Friday.",
              },
              {
                src: "/images/office-lamps.webp",
                alt: "A small team in a bright office talking around a long table under orange lamps",
                width: 1400,
                height: 934,
                title: "Anyone with a week to plan",
                text: "Side projects, studying, a launch. If it fits in five to fourteen days, it fits here.",
              },
            ].map((p, i) => (
              <Reveal key={p.title} delay={i * 100} className="flex">
                <article className="flex w-full flex-col overflow-hidden rounded-3xl border border-border bg-background transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-xl">
                  <Photo
                    bare
                    src={p.src}
                    alt={p.alt}
                    width={p.width}
                    height={p.height}
                  />
                  <div className="flex flex-1 flex-col gap-2 p-6">
                    <h3 className="text-xl">{p.title}</h3>
                    <p className="text-muted-foreground">{p.text}</p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
          <div className="text-center">
            <Link href="/sprints/new" className={buttonVariants({ size: "lg" })}>
              Plan a sprint
              <ArrowRight aria-hidden />
            </Link>
          </div>
        </Container>
      </section>

      {/* Coach */}
      <section
        aria-labelledby="coach-heading"
        className="overflow-hidden bg-secondary py-16 sm:py-24"
      >
        <Container className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <Reveal variant="left" className="flex flex-col gap-6">
            <h2 id="coach-heading" className="text-3xl sm:text-4xl">
              Stuck on scope? Ask the assistant
            </h2>
            <p className="text-lg text-muted-foreground">
              Describe the work and get a plan you can edit: what fits in five
              days, how to split a vague task, what to ask in the retro.
            </p>
            <figure
              aria-label="Example conversation"
              className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5"
            >
              <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2 text-primary-foreground">
                Help me scope a one-week sprint
              </p>
              <p className="max-w-[92%] rounded-2xl rounded-bl-md bg-muted px-4 py-3">
                Start with one goal for the week, then list everything you want
                done. Keep roughly 60% of your hours for it and park the rest in
                the backlog.
              </p>
            </figure>
            <div>
              <Link href="/chat" className={buttonVariants({ size: "lg" })}>
                Try the demo
                <ArrowRight aria-hidden />
              </Link>
            </div>
          </Reveal>
          <Reveal variant="right">
            <Image
              src="/images/team-idea.webp"
              alt="Illustration of three colleagues around a table with a light bulb above them"
              width={854}
              height={696}
              sizes="(min-width: 1024px) 640px, 100vw"
              className="h-auto w-full max-w-none lg:ml-4 lg:w-[calc(100%+3rem)]"
            />
          </Reveal>
        </Container>
      </section>

      {/* Pricing */}
      <section aria-labelledby="pricing-heading" className="py-16 sm:py-24">
        <Container className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <Reveal variant="left" className="flex flex-col gap-4">
            <h2 id="pricing-heading" className="text-3xl sm:text-4xl">
              Simple pricing: it is free
            </h2>
            <p className="text-lg text-muted-foreground">
              No trial clock, no card, no seats. Open Sprintwise and plan your
              first sprint now.
            </p>
          </Reveal>
          <Reveal variant="right">
            <div className="rounded-3xl border-2 border-primary bg-card p-6 shadow-xl sm:p-8">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="text-2xl">Sprintwise</h3>
                <p className="font-heading text-4xl font-semibold">
                  $0<span className="ml-1 text-base font-medium text-muted-foreground">to use</span>
                </p>
              </div>
              <ul className="mt-6 flex flex-col gap-3">
                {included.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check aria-hidden className="size-4 text-highlight" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                href="/sprints/new"
                className={cn(buttonVariants({ variant: "highlight", size: "lg" }), "mt-8 w-full")}
              >
                Start free
              </Link>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq-heading" className="bg-card py-16 sm:py-24">
        <Container className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <Reveal className="flex flex-col gap-3 lg:sticky lg:top-8 lg:self-start">
            <h2 id="faq-heading" className="text-3xl sm:text-4xl">
              Questions, answered
            </h2>
            <p className="text-lg text-muted-foreground">
              Anything missing? The sprint assistant can answer planning questions
              too.
            </p>
            <div>
              <Link href="/chat" className={buttonVariants({ variant: "outline", size: "lg" })}>
                Ask the assistant
                <ArrowRight aria-hidden />
              </Link>
            </div>
            <Image
              src="/images/board-hands.webp"
              alt="Illustration of four hands placing and pointing at sticky notes on a project board"
              width={1216}
              height={784}
              sizes="(min-width: 1024px) 380px, 100vw"
              className="mt-6 h-auto w-full max-w-sm"
            />
          </Reveal>
          <Reveal delay={100}>
            <Faq />
          </Reveal>
        </Container>
      </section>

      {/* Closing call to action: solid dark purple */}
      <section
        aria-labelledby="cta-heading"
        className="relative isolate overflow-hidden bg-deep text-primary-foreground [--ring:var(--highlight)]"
      >
        <Image
          src="/images/table-top.webp"
          alt=""
          fill
          sizes="100vw"
          className="-z-10 object-cover opacity-15"
        />
        <Container className="py-20 sm:py-28">
          <Reveal className="flex flex-col items-start gap-6 sm:items-center sm:text-center">
            <h2 id="cta-heading" className="max-w-2xl text-3xl sm:text-4xl">
              Start your first sprint today
            </h2>
            <p className="max-w-xl text-lg text-primary-foreground/90">
              Plan it in a minute, then try the assistant if you want a second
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

/** A fixed-size photo tile with a caption chip. The photo zooms slowly on hover. */
function GalleryTile({
  src,
  alt,
  caption,
  className,
  delay = 0,
}: {
  src: string;
  alt: string;
  caption: string;
  className?: string;
  delay?: number;
}) {
  return (
    <Reveal variant="scale" delay={delay} className={cn("flex", className)}>
      <figure className="group relative w-full overflow-hidden rounded-3xl shadow-lg">
        <Image
          src={src}
          alt={alt}
          fill
          sizes="(min-width: 768px) 560px, 100vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <figcaption className="absolute bottom-3 left-3 rounded-full bg-card px-3.5 py-1.5 text-sm font-semibold shadow-sm">
          {caption}
        </figcaption>
      </figure>
    </Reveal>
  );
}

/** A photo that zooms slowly on hover inside a rounded frame. */
function Photo({
  src,
  alt,
  width,
  height,
  bare = false,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Skip the rounded frame and shadow, for use inside a card. */
  bare?: boolean;
}) {
  return (
    <div className={cn("group overflow-hidden", !bare && "rounded-3xl shadow-lg")}>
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
        <h3 className="text-2xl sm:text-3xl">{title}</h3>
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
