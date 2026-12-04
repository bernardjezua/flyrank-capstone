/** Free assistant messages for a visitor who has not signed in. */
export const TRIAL_MESSAGES = 5;

/**
 * Backstop per network address. Higher than TRIAL_MESSAGES so people sharing a
 * connection (an office, a school) are not locked out by each other, but clearing
 * cookies cannot reset it.
 */
export const TRIAL_IP_MAX = 15;

/** Random id the proxy gives every anonymous browser. httpOnly: scripts cannot read it. */
export const ANON_COOKIE = "sw_anon";

export type TrialStatus =
  /** Supabase is not configured: no accounts, no limit. */
  | { enabled: false }
  | { enabled: true; signedIn: true }
  | { enabled: true; signedIn: false; remaining: number; limit: number };
