"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  actions,
  SPRINT_LENGTHS,
  sprintFormSchema,
  type Sprint,
  type SprintFormValues,
} from "@/lib/sprintwise";

const LENGTH_OPTIONS = SPRINT_LENGTHS.map((d) => ({ value: d, label: `${d} days` }));

/** Edit a sprint's name, goal, start and length. Save stays off until something changes. */
export function EditSprintDialog({
  sprint,
  open,
  onOpenChange,
}: {
  sprint: Sprint;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Edit sprint">
      {/* Mounted only while open, so it always starts from the saved values. */}
      {open && <EditForm sprint={sprint} onDone={() => onOpenChange(false)} />}
    </Modal>
  );
}

function EditForm({ sprint, onDone }: { sprint: Sprint; onDone: () => void }) {
  const form = useForm<SprintFormValues>({
    resolver: zodResolver(sprintFormSchema),
    defaultValues: {
      name: sprint.name,
      goal: sprint.goal,
      start: sprint.start,
      days: String(sprint.days) as SprintFormValues["days"],
    },
  });
  const { errors, isDirty } = form.formState;

  function onSubmit(values: SprintFormValues) {
    actions.updateSprint(sprint.id, values);
    onDone();
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <Field label="Name" error={errors.name?.message}>
        {(control) => <Input {...control} {...form.register("name")} autoComplete="off" />}
      </Field>
      <Field label="Goal" hint="One sentence. Optional" error={errors.goal?.message}>
        {(control) => <Textarea {...control} {...form.register("goal")} rows={3} />}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Start date" error={errors.start?.message}>
          {(control) => <Input type="date" {...control} {...form.register("start")} />}
        </Field>
        <Controller
          control={form.control}
          name="days"
          render={({ field }) => (
            <Field label="Length" error={errors.days?.message}>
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
      <div className="flex flex-wrap justify-end gap-3 pt-1">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={!isDirty}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
