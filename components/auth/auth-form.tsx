"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { StatefulButton, useRunStatus } from "@/components/ui/stateful-button";
import { rememberNextPath, safeNextPath } from "@/lib/auth/next-path";
import { getSupabaseBrowser } from "@/lib/supabase/client";

export const loginSchema = z.object({
  email: z.email("Enter a valid email address").max(254, "That email is too long"),
});
type LoginValues = z.infer<typeof loginSchema>;

const COOLDOWN_SECONDS = 60;

export type AuthMode = "signin" | "signup";

const COPY: Record<AuthMode, { idle: string; sent: string }> = {
  signin: { idle: "Email me a sign-in link", sent: "We sent a sign-in link to" },
  signup: { idle: "Email me a sign-up link", sent: "We sent a link to create your account to" },
};

type OtpError = { message: string; status?: number; code?: string };

function friendlyError(error: OtpError) {
  if (error.status === 429 || /rate.?limit/i.test(`${error.code} ${error.message}`)) {
    return "Too many sign-in emails were requested. Wait a minute and try again.";
  }
  return "We couldn't send the link. Check the address and try again.";
}

/** Signing in never creates an account, so an unknown address gets a pointer to sign up. */
function isUnknownAccount(error: OtpError) {
  return error.code === "otp_disabled" || /signups? not allowed/i.test(error.message);
}

/**
 * One field, no password: we email a link. Sign in only finds an existing account; sign up
 * creates one. Both screens share this form so they behave and read the same.
 */
export function AuthForm({ mode }: { mode: AuthMode }) {
  const copy = COPY[mode];
  const send_ = useRunStatus();
  const again = useRunStatus();
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const linkFailed = params.get("error") === "link";

  const [sentTo, setSentTo] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [unknown, setUnknown] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "" },
  });
  const { errors } = form.formState;

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  /** Resolves false when nothing was sent, so the button can show its error state. */
  async function send({ email }: LoginValues) {
    setServerError(null);
    setUnknown(false);
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      setServerError("Sign-in is not set up on this deployment.");
      return false;
    }
    rememberNextPath(next);

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: mode === "signup",
        // Come back to the site the person is on, not the project's Site URL (which is
        // localhost until it is changed). Must also be listed under Redirect URLs in Supabase.
        emailRedirectTo: `${window.location.origin}/auth/confirm`,
      },
    });
    if (error) {
      if (mode === "signin" && isUnknownAccount(error)) setUnknown(true);
      else setServerError(friendlyError(error));
      return false;
    }
    setSentTo(email);
    setCooldown(COOLDOWN_SECONDS);
    return true;
  }

  if (sentTo) {
    return (
      <div className="flex flex-col gap-4">
        <div
          role="status"
          className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-6 text-center"
        >
          <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
            <MailCheck aria-hidden className="size-6" />
          </span>
          <h2 className="text-xl">Check your email</h2>
          <p className="text-sm text-muted-foreground">
            {copy.sent} <strong className="text-foreground">{sentTo}</strong>. Open it on any
            device. It works once and expires in an hour.
          </p>
        </div>
        {serverError && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {serverError}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <StatefulButton
            variant="outline"
            status={again.status}
            disabled={cooldown > 0}
            onClick={() => form.handleSubmit((values) => again.run(() => send(values)))()}
            labels={{
              idle: cooldown > 0 ? `Send again in ${cooldown}s` : "Send again",
              loading: "Sending…",
              success: "Sent again",
              error: "Try again",
            }}
          />
          <Button type="button" variant="ghost" onClick={() => setSentTo(null)}>
            Use a different email
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit((values) => send_.run(() => send(values)))} noValidate className="flex flex-col gap-4">
      {linkFailed && (
        <p role="alert" className="rounded-xl border border-destructive bg-card p-3 text-sm font-medium text-destructive">
          That link has expired or was already used. Request a new one below.
        </p>
      )}
      <Field label="Email" error={errors.email?.message}>
        {(control) => (
          <Input
            {...control}
            {...form.register("email")}
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            autoFocus
          />
        )}
      </Field>
      {serverError && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {serverError}
        </p>
      )}
      {unknown && (
        <p role="alert" className="text-sm font-medium text-destructive">
          We couldn&apos;t find an account for that email.{" "}
          <Link href="/signup" className="underline underline-offset-4">
            Get started instead
          </Link>
        </p>
      )}
      <StatefulButton
        type="submit"
        size="lg"
        status={send_.status}
        labels={{ idle: copy.idle, loading: "Sending…", success: "Link sent", error: "Try again" }}
      />
    </form>
  );
}
