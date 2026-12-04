import { AVATAR_BUCKET } from "@/lib/profile";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { createSupabaseServer, getServerUser } from "@/lib/supabase/server";

/**
 * Permanently deletes the signed-in user's account. Their sprints, tasks and
 * settings go with it (the tables cascade from auth.users). The proxy already
 * answers 401 to visitors; the check here is repeated so this route is safe even
 * if the proxy is ever bypassed.
 */
export async function DELETE() {
  const user = await getServerUser();
  if (!user) return Response.json({ error: "Sign in to do that." }, { status: 401 });

  const admin = getSupabaseAdmin();
  if (!admin) return Response.json({ error: "Account deletion is not configured." }, { status: 503 });

  // Profile pictures live in storage, which does not cascade from the user row: remove them
  // first. Best effort: a missing bucket or empty folder must not block deleting the account.
  try {
    const avatars = admin.storage.from(AVATAR_BUCKET);
    const { data: files } = await avatars.list(user.id);
    if (files?.length) await avatars.remove(files.map((f) => `${user.id}/${f.name}`));
  } catch (error) {
    console.error("[api/account] avatar cleanup failed:", error);
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error("[api/account] delete failed:", error.message);
    return Response.json({ error: "We couldn't delete your account. Try again." }, { status: 500 });
  }

  // Clear the session cookie so the browser is signed out too.
  const supabase = await createSupabaseServer();
  await supabase?.auth.signOut({ scope: "local" });
  return Response.json({ ok: true });
}
