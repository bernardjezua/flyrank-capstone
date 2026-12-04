import { isAuthEnabled } from "@/lib/supabase/env";
import { getServerUser } from "@/lib/supabase/server";
import { TRIAL_MESSAGES, type TrialStatus } from "@/lib/trial";
import { trialRemaining } from "@/lib/trial-server";

/** What the chat needs to show: is there a limit, and how much of it is left. */
export async function GET(req: Request) {
  const noStore = { headers: { "Cache-Control": "no-store" } };
  let status: TrialStatus;
  if (!isAuthEnabled()) {
    status = { enabled: false };
  } else if (await getServerUser()) {
    status = { enabled: true, signedIn: true };
  } else {
    const remaining = await trialRemaining(req);
    status = {
      enabled: true,
      signedIn: false,
      // If the count cannot be read, show the full trial: the chat route is the real gate.
      remaining: remaining ?? TRIAL_MESSAGES,
      limit: TRIAL_MESSAGES,
    };
  }
  return Response.json(status, noStore);
}
