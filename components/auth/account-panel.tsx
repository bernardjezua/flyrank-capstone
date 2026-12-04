"use client";

import { LogOut, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { ProfileForm } from "@/components/auth/profile-form";
import { Container } from "@/components/container";
import { Loading } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { useSprintwise } from "@/lib/sprintwise";
import { getSupabaseBrowser } from "@/lib/supabase/client";

const card = "rounded-2xl border border-border bg-card";

export function AccountPanel() {
  const auth = useAuth();
  const router = useRouter();
  const data = useSprintwise();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (auth.status === "loading") {
    return (
      <Container className="py-5">
        <Loading label="Loading your account…" />
      </Container>
    );
  }
  if (auth.status !== "member") {
    // The proxy sends visitors to /login first; this covers a session that ended in this tab.
    return (
      <Container className="py-5">
        <p role="alert">
          You are not signed in.{" "}
          <a className="font-semibold underline" href="/login">
            Sign in
          </a>
        </p>
      </Container>
    );
  }

  async function deleteAccount() {
    setError(null);
    let deleted = false;
    try {
      const res = await fetch("/api/account", { method: "DELETE" });
      if (!res.ok) throw new Error(String(res.status));
      // The server ended the session; end it in this tab too, then go to the landing page.
      await getSupabaseBrowser()?.auth.signOut({ scope: "local" });
      router.replace("/");
      deleted = true;
    } catch {
      setError("We couldn't delete your account. Try again in a moment.");
    }
    return deleted;
  }

  const sprintCount = data?.sprints.length ?? 0;

  return (
    <Container className="py-5 sm:py-6">
      <div className="flex max-w-3xl flex-col gap-4 sm:gap-5">
        <section aria-labelledby="profile-heading" className={`${card} flex flex-col gap-5 p-4 sm:p-6`}>
          <div className="flex flex-col gap-1">
            <h2 id="profile-heading" className="text-lg">
              Profile
            </h2>
            <p className="text-sm text-muted-foreground">How you appear in Sprintwise and to the assistant.</p>
          </div>
          {auth.profile.loaded ? <ProfileForm /> : <Loading label="Loading your profile…" />}
        </section>

        <section aria-labelledby="signed-in-heading" className={`${card} flex flex-col gap-4 p-4 sm:p-6`}>
          <h2 id="signed-in-heading" className="text-lg">
            Account
          </h2>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="min-w-0 text-sm">
              <span className="block text-muted-foreground">Signed in as</span>
              <span className="block truncate font-semibold">{auth.email}</span>
              {data && (
                <span className="block text-muted-foreground tabular-nums">
                  {sprintCount} {sprintCount === 1 ? "sprint" : "sprints"} saved to this account
                </span>
              )}
            </p>
            <form action="/auth/signout" method="post">
              <Button type="submit" variant="outline">
                <LogOut aria-hidden />
                Sign out
              </Button>
            </form>
          </div>
        </section>

        <section
          aria-labelledby="delete-account-heading"
          className={`${card} flex flex-col gap-4 border-destructive/50 p-4 sm:p-6`}
        >
          <h2 id="delete-account-heading" className="text-lg">
            Delete account
          </h2>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-md text-sm text-muted-foreground">
              Permanently removes your account, sprints, tasks and settings. Chats saved in this browser stay
              until you clear them.
            </p>
            <Button type="button" variant="destructive" onClick={() => setConfirming(true)}>
              <Trash2 aria-hidden />
              Delete my account
            </Button>
          </div>
          {error && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete your account?"
        description={`This permanently deletes ${auth.email} and everything saved to it. There is no undo.`}
        confirmLabel="Delete account"
        onConfirm={deleteAccount}
      />
    </Container>
  );
}
