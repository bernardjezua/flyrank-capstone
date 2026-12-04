"use client";

import { X, TriangleAlert } from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { Button } from "@/components/ui/button";
import { setAssistantName } from "@/lib/assistant-profile";
import { EMPTY_PROFILE, suggestPreferredName, type Profile } from "@/lib/profile";
import { fetchProfile } from "@/lib/profile-client";
import { attachRemote, detachRemote, dismissSyncError, useSyncError } from "@/lib/sprintwise";
import { getSupabaseBrowser } from "@/lib/supabase/client";

export type AuthState =
  /** Checking the session. */
  | { status: "loading" }
  /** Supabase is not configured: demo only. */
  | { status: "disabled" }
  | { status: "visitor" }
  | {
      status: "member";
      email: string;
      userId: string;
      profile: Profile;
      /** Merge a change into the profile after it has been saved. */
      updateProfile: (patch: Partial<Profile>) => void;
    };

const AuthContext = createContext<AuthState>({ status: "loading" });

export function useAuth(): AuthState {
  return useContext(AuthContext);
}

type Session =
  | { status: "loading" }
  | { status: "disabled" }
  | { status: "visitor" }
  | { status: "member"; email: string; userId: string };

/**
 * Watches the Supabase session and points the sprint store at the right place:
 * the member's account when signed in, this browser's demo data otherwise. It also
 * loads the member's profile (name, picture) once for the whole app.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ status: "loading" });
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const syncError = useSyncError();

  useEffect(() => {
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      // Nothing to watch when Supabase is not configured: show demo-only UI.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSession({ status: "disabled" });
      return;
    }

    let current: string | null = null;
    const apply = (user: { id: string; email?: string } | null) => {
      if (!user) {
        current = null;
        setSession({ status: "visitor" });
        setProfile(EMPTY_PROFILE);
        detachRemote();
        return;
      }
      setSession({ status: "member", email: user.email ?? "", userId: user.id });
      void attachRemote(supabase, user.id);
      if (current === user.id) return; // token refresh for the same person: nothing to reload
      current = user.id;
      setProfile(EMPTY_PROFILE);
      fetchProfile(supabase)
        .then((loaded) => current === user.id && setProfile(loaded))
        // No profile table yet, or offline: behave as "not onboarded" without blocking anything.
        .catch(() => current === user.id && setProfile({ ...EMPTY_PROFILE, loaded: true }));
    };

    // Fires once with the current session, then on every sign-in, refresh and sign-out.
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      apply(next?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // The assistant addresses members by the name they chose (never by their email).
  useEffect(() => {
    const name =
      session.status === "member"
        ? (profile.preferredName ?? (suggestPreferredName(profile.fullName ?? "") || null))
        : null;
    setAssistantName(name);
  }, [session.status, profile.preferredName, profile.fullName]);

  const auth = useMemo<AuthState>(
    () =>
      session.status === "member"
        ? {
            ...session,
            profile,
            updateProfile: (patch) => setProfile((p) => ({ ...p, ...patch })),
          }
        : session,
    [session, profile],
  );

  return (
    <AuthContext.Provider value={auth}>
      {children}
      {syncError && (
        <div
          role="alert"
          className="fixed inset-x-3 bottom-4 z-40 mx-auto flex max-w-sm items-center gap-3 rounded-2xl border border-border bg-card p-2 pl-3 text-sm font-medium shadow-lg"
        >
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive"
          >
            <TriangleAlert className="size-4" />
          </span>
          <p className="flex-1">{syncError}</p>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Dismiss message"
            onClick={dismissSyncError}
          >
            <X aria-hidden />
          </Button>
        </div>
      )}
    </AuthContext.Provider>
  );
}
