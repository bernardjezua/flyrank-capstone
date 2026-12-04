import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { AuthForm, type AuthMode } from "@/components/auth/auth-form";
import { Container } from "@/components/container";
import { SpriteFx } from "@/components/ui/sprite-fx";
import { isAuthEnabled } from "@/lib/supabase/env";

const PAGE: Record<AuthMode, { title: string; lead: string; alt: ReactNode }> = {
  signin: {
    title: "Welcome back",
    lead: "Enter your email and we will send a link that signs you in.",
    alt: (
      <>
        New to Sprintwise?{" "}
        <Link href="/signup" className="font-semibold text-primary underline underline-offset-4">
          Get started
        </Link>
      </>
    ),
  },
  signup: {
    title: "Create your account",
    lead: "Save your sprints across devices and chat with the assistant without limits.",
    alt: (
      <>
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-primary underline underline-offset-4">
          Sign in
        </Link>
      </>
    ),
  },
};

/**
 * Sign in and sign up share one frame so they read as a pair: a navy brand panel with the
 * Sprintwise slime on one side, the form on the other. On a phone the panel becomes a band.
 */
export function AuthPage({ mode }: { mode: AuthMode }) {
  const page = PAGE[mode];
  // The header is 4rem plus its border; the box sits in the middle of what is left.
  return (
    <Container data-bare-page className="flex min-h-[calc(100dvh-4.0625rem)] items-center py-6 sm:py-10">
      <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-3xl border border-border bg-card shadow-md md:grid-cols-[1fr_1fr]">
        <aside className="flex flex-col items-center gap-4 bg-primary p-5 text-center text-primary-foreground md:justify-center md:gap-6 md:p-10">
          {/* The sheet has empty margins around the slime; negative margins trim them so it can be big. */}
          <SpriteFx name="slime" scale={2} className="-mx-2 -my-4 max-w-none md:hidden" />
          <SpriteFx name="slime" scale={3} className="-mx-8 -my-6 hidden max-w-none md:inline-block" />
          <div className="flex flex-col gap-1 md:gap-2">
            <p className="font-heading text-lg font-semibold md:text-2xl">Plan the sprint. Ship the sprint.</p>
            <p className="text-sm text-primary-foreground/85">
              A calm board for one person, with an assistant that has read your tasks.
            </p>
          </div>
        </aside>

        <section className="mx-auto flex w-full max-w-md flex-col justify-center gap-6 p-6 sm:p-10">
          <div className="flex flex-col gap-2 text-center">
            <h1 className="text-3xl">{page.title}</h1>
            <p className="text-muted-foreground">{page.lead}</p>
          </div>
          {isAuthEnabled() ? (
            <Suspense>
              <AuthForm mode={mode} />
            </Suspense>
          ) : (
            <p role="alert" className="rounded-2xl border border-border bg-card p-4 text-sm">
              Accounts are not set up on this deployment, so the app runs in demo mode.
            </p>
          )}
          <div className="flex flex-col gap-2 border-t border-border pt-5 text-center text-sm text-muted-foreground">
            <p>{page.alt}</p>
            <p>
              Just looking?{" "}
              <Link href="/board" className="font-semibold text-primary underline underline-offset-4">
                Try the demo
              </Link>{" "}
              with 5 free assistant messages.
            </p>
          </div>
        </section>
      </div>
    </Container>
  );
}
