"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Container } from "@/components/container";
import { Loading } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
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
    />
  );
}

function Settings({
  sprintDays,
  sprintCount,
}: {
  sprintDays: SettingsFormValues["sprintDays"];
  sprintCount: number;
}) {
  const [announcement, setAnnouncement] = useState("");
  const [confirming, setConfirming] = useState(false);

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: { sprintDays },
  });

  function save(values: SettingsFormValues) {
    actions.setSprintDays(Number(values.sprintDays));
    setAnnouncement(`Saved. New sprints default to ${values.sprintDays} days`);
  }

  return (
    <Container className="py-8">
      <div className="grid max-w-3xl gap-6">
      <form
        noValidate
        onSubmit={form.handleSubmit(save)}
        className="rounded-2xl border border-border bg-card p-5 sm:p-8"
      >
        <fieldset className="flex flex-col gap-4">
          <legend className="text-xl font-semibold font-heading">
            Default sprint length
          </legend>
          <p className="text-muted-foreground">
            New sprints start with this length. You can still change it for each
            sprint
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {SPRINT_LENGTHS.map((days) => (
              <label
                key={days}
                className="flex h-12 cursor-pointer items-center justify-center rounded-full border border-input bg-card font-semibold tabular-nums transition-colors hover:bg-accent has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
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
      </form>

      <section
        aria-labelledby="data-heading"
        className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 sm:p-8"
      >
        <h2 id="data-heading" className="text-xl">
          Your data
        </h2>
        <p className="text-muted-foreground">
          Sprints and tasks are stored in this browser only. You have{" "}
          {sprintCount} {sprintCount === 1 ? "sprint" : "sprints"} saved here.
        </p>
        {confirming ? (
          <div className="flex flex-col gap-3">
            <p role="alert">
              Erase everything and restore the example sprint? This cannot be
              undone.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  actions.reset();
                  setConfirming(false);
                  setAnnouncement("All data reset to the example sprint");
                }}
              >
                Yes, reset everything
              </Button>
              <Button type="button" variant="outline" onClick={() => setConfirming(false)}>
                Keep my data
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <Button type="button" variant="destructive" onClick={() => setConfirming(true)}>
              Reset all data
            </Button>
          </div>
        )}
      </section>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
      </div>
    </Container>
  );
}
