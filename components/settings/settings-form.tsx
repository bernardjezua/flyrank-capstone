"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useAuth } from "@/components/auth/auth-provider";
import { Container } from "@/components/container";
import { Loading } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import {
  actions,
  settingsFormSchema,
  SPRINT_LENGTHS,
  useSprintwise,
  type SettingsFormValues,
} from "@/lib/sprintwise";

const card = "rounded-2xl border border-border bg-card";

export function SettingsForm() {
  const data = useSprintwise();
  if (!data) {
    return (
      <Container>
        <Loading label="Loading settings…" />
      </Container>
    );
  }
  return (
    <Settings
      sprintDays={String(data.settings.sprintDays) as SettingsFormValues["sprintDays"]}
      sprintCount={data.sprints.length}
      coachContext={data.settings.coachContext}
    />
  );
}

function Settings({
  sprintDays,
  sprintCount,
  coachContext,
}: {
  sprintDays: SettingsFormValues["sprintDays"];
  sprintCount: number;
  coachContext: boolean;
}) {
  const auth = useAuth();
  const [announcement, setAnnouncement] = useState("");
  const [confirming, setConfirming] = useState(false);

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: { sprintDays, coachContext },
  });

  function save(values: SettingsFormValues) {
    actions.setSprintDays(Number(values.sprintDays));
    actions.setCoachContext(values.coachContext);
    setAnnouncement(`Saved. New sprints default to ${values.sprintDays} days`);
  }

  return (
    <Container className="py-5 sm:py-6">
      <div className="flex max-w-3xl flex-col gap-4 sm:gap-5">
        <form noValidate onSubmit={form.handleSubmit(save)} className="flex flex-col gap-4 sm:gap-5">
          <section aria-labelledby="length-heading" className={`${card} flex flex-col gap-4 p-4 sm:p-6`}>
            <fieldset className="flex flex-col gap-4">
              <legend id="length-heading" className="font-heading text-lg font-semibold">
                Default sprint length
              </legend>
              <p className="text-sm text-muted-foreground">
                Used for new sprints. You can still change it for each sprint.
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {SPRINT_LENGTHS.map((days) => (
                  <label
                    key={days}
                    className="flex h-10 cursor-pointer items-center justify-center rounded-lg border border-input bg-card text-sm font-semibold tabular-nums transition-colors hover:bg-accent has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
                  >
                    <input
                      type="radio"
                      value={days}
                      className="sr-only"
                      {...form.register("sprintDays", {
                        onChange: () => form.handleSubmit(save)(),
                      })}
                    />
                    {days} days
                  </label>
                ))}
              </div>
            </fieldset>
          </section>

          <section aria-labelledby="assistant-heading" className={`${card} flex flex-col gap-4 p-4 sm:p-6`}>
            <h2 id="assistant-heading" className="text-lg">
              Assistant
            </h2>
            <label className="flex cursor-pointer items-center justify-between gap-4">
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="font-semibold">Share my sprints with the assistant</span>
                <span className="text-sm text-muted-foreground">
                  Lets it talk about what you actually did. Sent to Gemini with your messages.
                </span>
              </span>
              <span className="relative shrink-0">
                <input
                  type="checkbox"
                  role="switch"
                  className="peer sr-only"
                  {...form.register("coachContext", {
                    onChange: () => form.handleSubmit(save)(),
                  })}
                />
                <span
                  aria-hidden
                  className="block h-7 w-12 rounded-full border border-input bg-secondary transition-colors peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring"
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute top-1 left-1 size-5 rounded-full bg-muted-foreground transition-[translate,background-color] peer-checked:translate-x-5 peer-checked:bg-primary-foreground"
                />
              </span>
            </label>
          </section>
        </form>

        <section
          aria-labelledby="data-heading"
          className={`${card} flex flex-col gap-4 p-4 sm:p-6`}
        >
          <h2 id="data-heading" className="text-lg">
            Your data
          </h2>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-md text-sm text-muted-foreground">
              {auth.status === "member"
                ? "Saved to your account."
                : "Saved in this browser only. Sign in to keep it across devices."}{" "}
              <span className="tabular-nums">
                {sprintCount} {sprintCount === 1 ? "sprint" : "sprints"}
              </span>{" "}
              here.
            </p>
            <Button type="button" variant="destructive" onClick={() => setConfirming(true)}>
              Reset all data
            </Button>
          </div>
          <ConfirmDialog
            open={confirming}
            onOpenChange={setConfirming}
            title="Reset all data?"
            description={`All ${sprintCount} ${sprintCount === 1 ? "sprint" : "sprints"} and their tasks will be erased and the example sprint restored. This can't be undone.`}
            confirmLabel="Reset everything"
            onConfirm={() => {
              actions.reset();
              setAnnouncement("All data reset to the example sprint");
            }}
          />
        </section>

        <p role="status" aria-live="polite" className="sr-only">
          {announcement}
        </p>
      </div>
    </Container>
  );
}
