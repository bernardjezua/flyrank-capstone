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
    <Container className="py-5">
      <div className="grid max-w-3xl gap-4">
      <form
        noValidate
        onSubmit={form.handleSubmit(save)}
        className="rounded-2xl border border-border bg-card p-4 sm:p-5"
      >
        <fieldset className="flex flex-col gap-4">
          <legend className="text-base font-semibold font-heading">
            Default sprint length
          </legend>
          <p className="text-sm text-muted-foreground">Used for new sprints. Changeable per sprint</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {SPRINT_LENGTHS.map((days) => (
              <label
                key={days}
                className="flex h-10 cursor-pointer items-center justify-center rounded-full border border-input bg-card font-semibold tabular-nums transition-colors hover:bg-accent has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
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
        <label className="mt-5 flex cursor-pointer items-start gap-3 border-t border-hairline pt-5">
          <input
            type="checkbox"
            className="mt-0.5 size-5 shrink-0 accent-primary"
            {...form.register("coachContext", {
              onChange: () => form.handleSubmit(save)(),
            })}
          />
          <span className="flex flex-col gap-0.5">
            <span className="font-semibold">Share my sprints with the assistant</span>
            <span className="text-sm text-muted-foreground">
              Lets it talk about what you actually did. Sent to Gemini with your messages
            </span>
          </span>
        </label>
      </form>

      <section
        aria-labelledby="data-heading"
        className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:p-5"
      >
        <h2 id="data-heading" className="text-base">
          Your data
        </h2>
        <p className="text-sm text-muted-foreground">
          {auth.status === "member"
            ? "Saved to your account."
            : "Saved in this browser only. Sign in to keep it across devices."}{" "}
          {sprintCount}{" "}
          {sprintCount === 1 ? "sprint" : "sprints"} here.
        </p>
        <div>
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
