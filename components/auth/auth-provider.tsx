"use client";

import { X } from "lucide-react";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import { attachRemote, detachRemote, dismissSyncError, useSyncError } from "@/lib/sprintwise";

export type AuthState =
  /** Checking the session. */
  | { status: "loading" }
  /** Supabase is not configured: demo only. */
  | { status: "disabled" }
  | { status: "visitor" }
  | { status: "member"; email: string; userId: string };

const AuthContext = createContext<AuthState>({ status: "loading" });

export function useAuth(): AuthState {
  return useContext(AuthContext);
}

/**
 * Watches the Supabase session and points the sprint store at the right place:
 * the member's account when signed in, this browser's demo data otherwise.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<AuthState>({ status: "loading" });
  const syncError = useSyncError();

  useEffect(() => {
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      // Nothing to watch when Supabase is not configured: show demo-only UI.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAuth({ status: "disabled" });
      return;
    }

    const apply = (user: { id: string; email?: string } | null) => {
      if (user) {
        setAuth({ status: "member", email: user.email ?? "", userId: user.id });
        void attachRemote(supabase, user.id);
      } else {
        setAuth({ status: "visitor" });
        detachRemote();
      }
    };

    // Fires once with the current session, then on every sign-in, refresh and sign-out.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      apply(session?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={auth}>
      {children}
      {syncError && (
        <div
          role="alert"
          className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-md items-start gap-3 rounded-2xl border border-destructive bg-card p-3 text-sm shadow-lg"
        >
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
