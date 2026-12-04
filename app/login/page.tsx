import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LoginForm } from "@/components/auth/login-form";
import { Container } from "@/components/container";
import { isAuthEnabled } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <Container className="flex justify-center py-10 sm:py-16">
      <div className="flex w-full max-w-md flex-col gap-6">
        <div className="flex flex-col gap-2 text-center">
          <h1 className="text-3xl">Sign in to Sprintwise</h1>
          <p className="text-muted-foreground">
            Save your sprints across devices and chat with the assistant without limits.
          </p>
        </div>
        {isAuthEnabled() ? (
          <Suspense>
            <LoginForm />
          </Suspense>
        ) : (
          <p role="alert" className="rounded-2xl border border-border bg-card p-4 text-sm">
            Sign-in is not set up on this deployment, so the app runs in demo mode.
          </p>
        )}
        <p className="text-center text-sm text-muted-foreground">
          Just looking?{" "}
          <Link href="/board" className="font-semibold text-primary underline underline-offset-4">
            Try the demo
          </Link>{" "}
          with 5 free assistant messages.
        </p>
      </div>
    </Container>
  );
}
