"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";

import { DayTicks } from "@/components/day-ticks";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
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
      <div className="mx-auto grid w-full max-w-5xl items-start gap-6 p-4 sm:p-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="lg:col-span-2">
          <h2 className="text-3xl sm:text-4xl">New sprint</h2>
          <p className="mt-2 text-lg text-muted-foreground">
            Name your sprint, set its dates and write its goal.
          </p>
        </div>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-8"
        >
          <Field label="Name" error={errors.name?.message}>
            {(control) => <Input {...control} {...form.register("name")} autoComplete="off" />}
          </Field>

          <Field
            label="Goal"
            hint="One sentence on what this sprint is for. Optional"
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

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Start date" error={errors.start?.message}>
              {(control) => <Input type="date" {...control} {...form.register("start")} />}
            </Field>
            <Field
              label="Length"
              hint={ends ? `Ends ${ends}` : undefined}
              error={errors.days?.message}
            >
              {(control) => (
                <Select {...control} {...form.register("days")}>
                  {SPRINT_LENGTHS.map((d) => (
                    <option key={d} value={d}>
                      {d} days
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Button type="submit" size="lg" disabled={isSubmitting}>
              Create sprint
            </Button>
            <Link href="/sprints" className={buttonVariants({ variant: "outline", size: "lg" })}>
              Cancel
            </Link>
          </div>
        </form>

        <aside
          aria-labelledby="preview-heading"
          className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6 lg:sticky lg:top-0"
        >
          <h3 id="preview-heading" className="text-xl">
            Preview
          </h3>
          <p className="font-heading text-2xl font-semibold break-words">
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
            <p className="text-sm text-muted-foreground">Pick a start date to see the days</p>
          )}
          <p className="border-t border-hairline pt-4 text-sm text-muted-foreground">
            Short sprints are easier to finish. If the goal needs more than one
            sentence, split the sprint.
          </p>
        </aside>
      </div>
    </div>
  );
}
