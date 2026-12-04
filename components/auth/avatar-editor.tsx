"use client";

import { ImagePlus, Trash2 } from "lucide-react";
import { useId, useRef, useState, type ChangeEvent } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { Avatar } from "@/components/auth/avatar";
import { buttonVariants, Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { AVATAR_TYPES, greetingName, validateAvatar } from "@/lib/profile";
import { removeAvatar, uploadAvatar } from "@/lib/profile-client";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/** Upload, replace or remove the profile picture. Saves immediately, separately from the form. */
export function AvatarEditor() {
  const auth = useAuth();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  if (auth.status !== "member") return null;
  const { profile, userId, email, updateProfile } = auth;

  async function onPick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow choosing the same file again later
    if (!file) return;

    const problem = validateAvatar(file);
    setMessage("");
    setError(problem);
    const supabase = getSupabaseBrowser();
    if (problem || !supabase) return;

    setBusy(true);
    try {
      const saved = await uploadAvatar(supabase, userId, file, profile.avatarPath);
      updateProfile(saved);
      setMessage("Profile picture updated.");
    } catch {
      setError("We couldn't upload that picture. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function onRemove() {
    const supabase = getSupabaseBrowser();
    if (!supabase || !profile.avatarPath) return true;
    setBusy(true);
    setError(null);
    try {
      await removeAvatar(supabase, userId, profile.avatarPath);
      updateProfile({ avatarPath: null, avatarUrl: null });
      setMessage("Profile picture removed.");
      return true;
    } catch {
      setError("We couldn't remove your picture. Try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  const name = greetingName(profile, email);

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Avatar src={profile.avatarUrl} name={name} email={email} className="size-20 text-2xl" />
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          {/* A real file input, visually hidden; the label is the button so it works by keyboard too. */}
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={AVATAR_TYPES.join(",")}
            onChange={onPick}
            disabled={busy}
            className="peer sr-only"
          />
          <label
            htmlFor={inputId}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "cursor-pointer peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring",
              busy && "pointer-events-none opacity-50",
            )}
          >
            <ImagePlus aria-hidden />
            {profile.avatarUrl ? "Change photo" : "Upload photo"}
          </label>
          {profile.avatarPath && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => setConfirming(true)}
            >
              <Trash2 aria-hidden />
              Remove
            </Button>
          )}
        </div>
        <p className="text-sm text-muted-foreground">PNG, JPEG or WebP, up to 2 MB.</p>
        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}
        <p role="status" aria-live="polite" className="sr-only">
          {busy ? "Saving your picture." : message}
        </p>
      </div>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Remove your profile picture?"
        description="Your initials will be shown instead. You can upload a new picture any time."
        confirmLabel="Remove picture"
        onConfirm={onRemove}
      />
    </div>
  );
}
