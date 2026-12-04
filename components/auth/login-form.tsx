"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { rememberNextPath, safeNextPath } from "@/lib/auth/next-path";
import { getSupabaseBrowser } from "@/lib/supabase/client";

export const loginSchema = z.object({
  email: z.email("Enter a valid email address").max(254, "That email is too long"),
});
type LoginValues = z.infer<typeof loginSchema>;

const COOLDOWN_SECONDS = 60;

function friendlyError(error: { message: string; status?: number; code?: string }) {
  if (error.status === 429 || /rate.?limit/i.test(`${error.code} ${error.message}`)) {
    return "Too many sign-in emails were requested. Wait a minute and try again.";
  }
  return "We couldn't send the link. Check the address and try again.";
}

/** One field, no password: we email a link that signs you in (or creates your account). */
export function LoginForm() {
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const linkFailed = params.get("error") === "link";

  const [sentTo, setSentTo] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "" },
  });
  const { errors, isSubmitting } = form.formState;

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function send({ email }: LoginValues) {
    setServerError(null);
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      setServerError("Sign-in is not set up on this deployment.");
      return;
    }
    rememberNextPath(next);

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true },
    });
    if (error) {
      setServerError(friendlyError(error));
      return;
    }
    setSentTo(email);
    setCooldown(COOLDOWN_SECONDS);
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
            We sent a sign-in link to <strong className="text-foreground">{sentTo}</strong>. Open it on
            any device. It works once and expires in an hour.
          </p>
        </div>
        {serverError && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {serverError}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={cooldown > 0 || isSubmitting}
            onClick={() => form.handleSubmit(send)()}
          >
            {cooldown > 0 ? `Send again in ${cooldown}s` : "Send again"}
          </Button>
          <Button type="button" variant="ghost" onClick={() => setSentTo(null)}>
            Use a different email
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(send)} noValidate className="flex flex-col gap-4">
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
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting ? "Sending…" : "Email me a sign-in link"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        New here? The same link creates your account. No password to remember.
      </p>
    </form>
  );
}
