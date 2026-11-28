"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  COLUMNS,
  taskFormSchema,
  type TaskFormValues,
} from "@/lib/board";

const fieldClass =
  "w-full rounded-lg border border-input bg-background px-3 py-2 text-base aria-invalid:border-destructive";

export function AddTaskForm({
  onAdd,
}: {
  onAdd: (values: TaskFormValues) => void;
}) {
  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: { title: "", notes: "", column: "backlog" },
  });

  const submit = handleSubmit((values) => {
    onAdd(values);
    reset({ title: "", notes: "", column: values.column });
    setFocus("title");
  });

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-labelledby="add-task-heading"
      className="grid gap-4 rounded-xl border border-border bg-card p-4 text-card-foreground sm:grid-cols-2"
    >
      <h2
        id="add-task-heading"
        className="text-xl font-semibold sm:col-span-2"
      >
        Add a task
      </h2>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="task-title" className="text-sm font-medium">
          Title
        </label>
        <input
          id="task-title"
          type="text"
          autoComplete="off"
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={errors.title ? "task-title-error" : undefined}
          className={fieldClass}
          {...register("title")}
        />
        {errors.title && (
          <p id="task-title-error" className="text-sm text-destructive">
            {errors.title.message}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="task-column" className="text-sm font-medium">
          Column
        </label>
        <select id="task-column" className={fieldClass} {...register("column")}>
          {COLUMNS.map((column) => (
            <option key={column.id} value={column.id}>
              {column.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <label htmlFor="task-notes" className="text-sm font-medium">
          Notes <span className="text-muted-foreground">(optional)</span>
        </label>
        <textarea
          id="task-notes"
          rows={2}
          aria-invalid={errors.notes ? true : undefined}
          aria-describedby={errors.notes ? "task-notes-error" : undefined}
          className={fieldClass}
          {...register("notes")}
        />
        {errors.notes && (
          <p id="task-notes-error" className="text-sm text-destructive">
            {errors.notes.message}
          </p>
        )}
      </div>

      <div className="sm:col-span-2">
        <Button type="submit" size="lg">
          <Plus aria-hidden="true" data-icon="inline-start" />
          Add task
        </Button>
      </div>
    </form>
  );
}
