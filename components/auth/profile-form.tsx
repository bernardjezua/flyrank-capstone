"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { useAuth } from "@/components/auth/auth-provider";
import { AvatarEditor } from "@/components/auth/avatar-editor";
import { Button } from "@/components/ui/button";
import { StatefulButton, useRunStatus } from "@/components/ui/stateful-button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { toIso } from "@/lib/dates";
import {
  GENDER_LABEL,
  GENDERS,
  profileSchema,
  suggestPreferredName,
  type ProfileFormValues,
} from "@/lib/profile";
import { saveProfile } from "@/lib/profile-client";
import { getSupabaseBrowser } from "@/lib/supabase/client";

const GENDER_OPTIONS = GENDERS.map((g) => ({ value: g, label: GENDER_LABEL[g] }));

/**
 * Name, how to address them, gender, birthdate and (read-only) email, plus the
 * profile picture. Used for first-time onboarding and for editing later.
 */
export function ProfileForm({
  onSaved,
  onSkip,
  submitLabel = "Save profile",
}: {
  onSaved?: () => void;
  onSkip?: () => void;
  submitLabel?: string;
}) {
  const auth = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const save = useRunStatus();

  const profile = auth.status === "member" ? auth.profile : null;
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: profile?.fullName ?? "",
      preferredName: profile?.preferredName ?? "",
      gender: profile?.gender ?? "prefer_not_to_say",
      birthdate: profile?.birthdate ?? "",
    },
  });
  const { errors, isDirty } = form.formState;

  if (auth.status !== "member") return null;
  const { userId, email, updateProfile } = auth;

  function onSubmit(values: ProfileFormValues) {
    setServerError(null);
    setSaved(false);
    return save.run(async () => {
      const supabase = getSupabaseBrowser();
      if (!supabase) return false;
      try {
        await saveProfile(supabase, userId, values);
      } catch {
        setServerError("We couldn't save your profile. Try again in a moment.");
        return false;
      }
      commit(values);
    });
  }

  function commit(values: ProfileFormValues) {
    // What was just saved is the new baseline, so Save goes quiet again until the next change.
    form.reset(values);
    updateProfile({
      loaded: true,
      onboarded: true,
      fullName: values.fullName,
      preferredName: values.preferredName,
      gender: values.gender,
      birthdate: values.birthdate === "" ? null : values.birthdate,
    });
    setSaved(true);
    onSaved?.();
  }

  const fullName = form.register("fullName");

  return (
    <div className="flex flex-col gap-5">
      <AvatarEditor />

      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" error={errors.fullName?.message}>
          {(control) => (
            <Input
              {...control}
              {...fullName}
              autoComplete="name"
              placeholder="Samantha Reyes"
              onBlur={(event) => {
                void fullName.onBlur(event);
                // Offer the first name until they choose something else.
                if (!form.getValues("preferredName")) {
                  form.setValue("preferredName", suggestPreferredName(event.target.value));
                }
              }}
            />
          )}
        </Field>

        <Field
          label="What should we call you?"
          hint="Used in greetings and by the assistant."
          error={errors.preferredName?.message}
        >
          {(control) => (
            <Input
              {...control}
              {...form.register("preferredName")}
              autoComplete="nickname"
              placeholder="Sam"
            />
          )}
        </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            control={form.control}
            name="gender"
            render={({ field }) => (
              <Field label="Gender" error={errors.gender?.message}>
                {(control) => (
                  <Select
                    {...control}
                    name={field.name}
                    value={field.value}
                    onValueChange={field.onChange}
                    options={GENDER_OPTIONS}
                  />
                )}
              </Field>
            )}
          />

          <Field label="Birthdate" hint="Optional." error={errors.birthdate?.message}>
            {(control) => (
              <Input
                {...control}
                {...form.register("birthdate")}
                type="date"
                max={toIso(new Date())}
                autoComplete="bday"
              />
            )}
          </Field>
        </div>

        <Field
          label="Email"
          hint="This is how you sign in. To use another address, sign out and sign in with it."
        >
          {(control) => <Input {...control} value={email} readOnly type="email" autoComplete="email" />}
        </Field>

        {serverError && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {serverError}
          </p>
        )}
        <p role="status" aria-live="polite" className="sr-only">
          {saved ? "Profile saved." : ""}
        </p>

        <div className="flex flex-wrap gap-3 pt-1">
          <StatefulButton
            type="submit"
            status={save.status}
            disabled={save.status === "idle" && !isDirty}
            labels={{ idle: submitLabel, loading: "Saving…", success: "Saved", error: "Try again" }}
          />
          {onSkip && (
            <Button type="button" variant="ghost" onClick={onSkip}>
              Skip for now
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
