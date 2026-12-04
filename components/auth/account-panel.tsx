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

  return (
    <Container className="py-5">
      <div className="flex max-w-2xl flex-col gap-4">
        <section
          aria-labelledby="profile-heading"
          className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5"
        >
          <h2 id="profile-heading" className="text-base">
            Profile
          </h2>
          {auth.profile.loaded ? <ProfileForm /> : <Loading label="Loading your profile…" />}
        </section>

        <section
          aria-labelledby="signed-in-heading"
          className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:p-5"
        >
          <h2 id="signed-in-heading" className="text-base">
            Signed in
          </h2>
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{auth.email}</span>
            {data && (
              <>
                {" "}
                · {data.sprints.length} {data.sprints.length === 1 ? "sprint" : "sprints"} saved to your
                account
              </>
            )}
          </p>
          <form action="/auth/signout" method="post">
            <Button type="submit" variant="outline">
              <LogOut aria-hidden />
              Sign out
            </Button>
          </form>
        </section>

        <section
          aria-labelledby="delete-account-heading"
          className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:p-5"
        >
          <h2 id="delete-account-heading" className="text-base">
            Delete account
          </h2>
          <p className="text-sm text-muted-foreground">
            Permanently removes your account, sprints, tasks and settings. Chats saved in this browser stay
            until you clear them.
          </p>
          {error && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          )}
          <div>
            <Button type="button" variant="destructive" onClick={() => setConfirming(true)}>
              <Trash2 aria-hidden />
              Delete my account
            </Button>
          </div>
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
