"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";

import { DayTicks } from "@/components/day-ticks";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  addDays,
  endDate,
  formatDay,
  formatRange,
  isIsoDate,
  todayIndex,
  toIso,
  weekdayShort,
} from "@/lib/dates";
import {
  actions,
  SPRINT_LENGTHS,
  sprintFormSchema,
  useSprintwise,
  type SprintFormValues,
} from "@/lib/sprintwise";

const LENGTH_OPTIONS = SPRINT_LENGTHS.map((d) => ({ value: d, label: `${d} days` }));

/** The new-sprint form with a live preview. Lives inside the sprints workspace. */
export function SprintForm() {
  const data = useSprintwise();
  if (!data) return null;
  return (
    <Form
      defaultName={`Sprint ${data.sprints.length + 1}`}
      defaultDays={String(data.settings.sprintDays) as SprintFormValues["days"]}
    />
  );
}

function Form({
  defaultName,
  defaultDays,
}: {
  defaultName: string;
  defaultDays: SprintFormValues["days"];
}) {
  const router = useRouter();
  const form = useForm<SprintFormValues>({
    resolver: zodResolver(sprintFormSchema),
    defaultValues: {
      name: defaultName,
      goal: "",
      start: toIso(new Date()),
      days: defaultDays,
    },
  });
  const { errors, isSubmitting } = form.formState;

  const [name, start, days] = useWatch({
    control: form.control,
    name: ["name", "start", "days"],
  });
  const valid = isIsoDate(start);
  const length = Number(days);
  const ends = valid ? formatDay(endDate(start, length)) : null;
  const ticks = valid
    ? Array.from({ length }, (_, i) => {
        const day = addDays(start, i);
        return length <= 7 ? weekdayShort(day) : String(Number(day.slice(8)));
      })
    : [];

  function onSubmit(values: SprintFormValues) {
    const id = actions.addSprint(values);
    router.push(`/sprints/${id}`);
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="grid w-full items-start gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <h2 className="text-xl lg:col-span-2">New sprint</h2>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5"
        >
          <Field label="Name" error={errors.name?.message}>
            {(control) => <Input {...control} {...form.register("name")} autoComplete="off" />}
          </Field>

          <Field
            label="Goal"
            hint="One sentence. Optional"
            error={errors.goal?.message}
          >
            {(control) => (
              <Textarea
                {...control}
                {...form.register("goal")}
                rows={3}
                className="min-h-24"
                placeholder="Ship the first version of the board"
              />
            )}
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Start date" error={errors.start?.message}>
              {(control) => <Input type="date" {...control} {...form.register("start")} />}
            </Field>
            <Controller
              control={form.control}
              name="days"
              render={({ field }) => (
                <Field
                  label="Length"
                  hint={ends ? `Ends ${ends}` : undefined}
                  error={errors.days?.message}
                >
                  {(control) => (
                    <Select
                      {...control}
                      name={field.name}
                      value={field.value}
                      onValueChange={field.onChange}
                      options={LENGTH_OPTIONS}
                    />
                  )}
                </Field>
              )}
            />
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Button type="submit" disabled={isSubmitting}>
              Create sprint
            </Button>
            <Link href="/sprints" className={buttonVariants({ variant: "outline" })}>
              Cancel
            </Link>
          </div>
        </form>

        <aside
          aria-labelledby="preview-heading"
          className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 lg:sticky lg:top-0"
        >
          <h3 id="preview-heading" className="text-base">
            Preview
          </h3>
          <p className="font-heading text-lg font-semibold break-words">
            {name.trim() || "Untitled sprint"}
          </p>
          {valid ? (
            <>
              <p className="text-sm text-muted-foreground tabular-nums">
                {formatRange(start, length)} · {length} days
              </p>
              <DayTicks
                labels={ticks}
                today={todayIndex(start, length, toIso(new Date()))}
                label="Days of the new sprint"
              />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Pick a start date</p>
          )}
          
        </aside>
      </div>
    </div>
  );
}
