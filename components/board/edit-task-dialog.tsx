"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { actions, taskFormSchema, type Task } from "@/lib/sprintwise";

const titleSchema = taskFormSchema.pick({ title: true });

/** Rename a task. Save stays off until the title changes. */
export function EditTaskDialog({
  task,
  onClose,
  onRenamed,
}: {
  task: Task | null;
  onClose: () => void;
  onRenamed: (task: Task, title: string) => void;
}) {
  return (
    <Modal open={task !== null} onOpenChange={(open) => !open && onClose()} title="Edit task">
      {task && <EditForm key={task.id} task={task} onClose={onClose} onRenamed={onRenamed} />}
    </Modal>
  );
}

function EditForm({
  task,
  onClose,
  onRenamed,
}: {
  task: Task;
  onClose: () => void;
  onRenamed: (task: Task, title: string) => void;
}) {
  const form = useForm<{ title: string }>({
    resolver: zodResolver(titleSchema),
    defaultValues: { title: task.title },
  });
  const { errors, isDirty } = form.formState;

  function onSubmit({ title }: { title: string }) {
    actions.renameTask(task.id, title);
    onRenamed(task, title);
    onClose();
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <Field label="Task" error={errors.title?.message}>
        {(control) => <Input {...control} {...form.register("title")} autoComplete="off" />}
      </Field>
      <div className="flex flex-wrap justify-end gap-3">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={!isDirty}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
