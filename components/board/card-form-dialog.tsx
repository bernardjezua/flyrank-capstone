"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  cardFormSchema,
  toCardInput,
  type CardFormValues,
} from "@/lib/board/schema";
import {
  PRIORITIES,
  PRIORITY_LABELS,
  type CardInput,
} from "@/lib/board/types";

const TITLE_ID = "card-title";

const PRIORITY_ITEMS = PRIORITIES.map((value) => ({
  value,
  label: PRIORITY_LABELS[value],
}));

/** id plus the aria attributes that tie a control to its hint and error text. */
function fieldA11y(name: keyof CardFormValues, hasHint: boolean, hasError: boolean) {
  const base = `card-${name}`;
  const describedBy = [
    hasHint ? `${base}-hint` : null,
    hasError ? `${base}-error` : null,
  ]
    .filter(Boolean)
    .join(" ");
  return {
    id: base,
    "aria-invalid": hasError || undefined,
    "aria-describedby": describedBy || undefined,
  };
}

function FieldError({ name, message }: { name: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={`card-${name}-error`} role="alert" className="text-sm text-destructive">
      {message}
    </p>
  );
}

function Hint({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <p id={`card-${name}-hint`} className="text-sm text-muted-foreground">
      {children}
    </p>
  );
}

const Required = () => (
  <span className="font-normal text-muted-foreground">(required)</span>
);

interface CardFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  heading: string;
  description: string;
  submitLabel: string;
  defaultValues: CardFormValues;
  onSubmit: (input: CardInput) => void;
}

export function CardFormDialog({
  open,
  onOpenChange,
  heading,
  description,
  submitLabel,
  defaultValues,
  onSubmit,
}: CardFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
        initialFocus={() => document.getElementById(TITLE_ID)}
      >
        <DialogHeader>
          <DialogTitle>{heading}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so every open starts from fresh form state. */}
        <CardForm
          defaultValues={defaultValues}
          submitLabel={submitLabel}
          onSubmit={onSubmit}
        />
      </DialogContent>
    </Dialog>
  );
}

function CardForm({
  defaultValues,
  submitLabel,
  onSubmit,
}: Pick<CardFormDialogProps, "defaultValues" | "submitLabel" | "onSubmit">) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<CardFormValues>({
    resolver: zodResolver(cardFormSchema),
    defaultValues,
  });

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) => onSubmit(toCardInput(values)))}
      className="grid gap-4"
    >
      <div className="grid gap-1.5">
        <Label htmlFor={TITLE_ID}>
          Title <Required />
        </Label>
        <Input
          {...register("title")}
          {...fieldA11y("title", false, !!errors.title)}
          autoComplete="off"
        />
        <FieldError name="title" message={errors.title?.message} />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="card-description">Description</Label>
        <Textarea
          {...register("description")}
          {...fieldA11y("description", false, !!errors.description)}
        />
        <FieldError name="description" message={errors.description?.message} />
      </div>

      <div className="grid gap-1.5">
        <Label id="card-priority-label" htmlFor="card-priority">
          Priority
        </Label>
        <Controller
          control={control}
          name="priority"
          render={({ field }) => (
            <Select
              items={PRIORITY_ITEMS}
              value={field.value}
              onValueChange={(value) => {
                if (value !== null) field.onChange(value);
              }}
              name={field.name}
            >
              <SelectTrigger
                ref={field.ref}
                id="card-priority"
                aria-labelledby="card-priority-label"
                className="w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRIORITY_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="card-estimate">Estimate (points)</Label>
        <Input
          {...register("estimate")}
          {...fieldA11y("estimate", true, !!errors.estimate)}
          inputMode="numeric"
          autoComplete="off"
        />
        <Hint name="estimate">Optional. A whole number from 0 to 100.</Hint>
        <FieldError name="estimate" message={errors.estimate?.message} />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="card-sprintId">
          Sprint ID <Required />
        </Label>
        <Input
          {...register("sprintId")}
          {...fieldA11y("sprintId", true, !!errors.sprintId)}
          autoComplete="off"
        />
        <Hint name="sprintId">For example S-12. Up to 20 characters.</Hint>
        <FieldError name="sprintId" message={errors.sprintId?.message} />
      </div>

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>
          Cancel
        </DialogClose>
        <Button type="submit">{submitLabel}</Button>
      </DialogFooter>
    </form>
  );
}
