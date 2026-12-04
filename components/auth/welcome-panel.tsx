"use client";

import { useRouter, useSearchParams } from "next/navigation";

import { useAuth } from "@/components/auth/auth-provider";
import { ProfileForm } from "@/components/auth/profile-form";
import { Loading } from "@/components/empty-state";
import { safeNextPath } from "@/lib/auth/next-path";
import { skipOnboarding } from "@/lib/profile-client";
import { getSupabaseBrowser } from "@/lib/supabase/client";

/** First-time onboarding: a few questions, all skippable, then on to where they were going. */
export function WelcomePanel() {
  const auth = useAuth();
  const router = useRouter();
  const next = safeNextPath(useSearchParams().get("next"));

  if (auth.status === "loading" || (auth.status === "member" && !auth.profile.loaded)) {
    return <Loading label="Getting your profile…" />;
  }
  if (auth.status !== "member") {
    return (
      <p role="alert" className="text-sm">
        Your session has ended.{" "}
        <a className="font-semibold underline" href="/login">
          Sign in again
        </a>
      </p>
    );
  }

  const { userId, updateProfile } = auth;

  async function skip() {
    const supabase = getSupabaseBrowser();
    // Skipping must never trap anyone: if remembering it fails, still let them through.
    if (supabase) await skipOnboarding(supabase, userId).catch(() => undefined);
    updateProfile({ onboarded: true });
    router.replace(next);
  }

  return (
    <ProfileForm
      submitLabel="Save and continue"
      onSaved={() => router.replace(next)}
      onSkip={skip}
    />
  );
}
