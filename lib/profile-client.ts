import type { SupabaseClient } from "@supabase/supabase-js";

import {
  avatarPathFor,
  AVATAR_BUCKET,
  GENDERS,
  type Gender,
  type Profile,
  type ProfileFormValues,
} from "@/lib/profile";

/** Supabase calls for the profile. Each one acts as the signed-in user, so RLS applies. */

function urlFor(client: SupabaseClient, path: string | null): string | null {
  return path ? client.storage.from(AVATAR_BUCKET).getPublicUrl(path).data.publicUrl : null;
}

export async function fetchProfile(client: SupabaseClient): Promise<Profile> {
  const { data, error } = await client
    .from("profiles")
    .select("full_name,preferred_name,gender,birthdate,avatar_path,onboarded_at")
    .maybeSingle();
  if (error) throw new Error(error.message);

  const path = (data?.avatar_path as string | null | undefined) ?? null;
  const gender = data?.gender as string | null | undefined;
  return {
    loaded: true,
    onboarded: !!data?.onboarded_at,
    fullName: (data?.full_name as string | null | undefined) ?? null,
    preferredName: (data?.preferred_name as string | null | undefined) ?? null,
    gender: (GENDERS as readonly string[]).includes(gender ?? "") ? (gender as Gender) : null,
    birthdate: (data?.birthdate as string | null | undefined) ?? null,
    avatarPath: path,
    avatarUrl: urlFor(client, path),
  };
}

/** Saves the form and marks onboarding done. Leaves the picture alone (it has its own calls). */
export async function saveProfile(client: SupabaseClient, userId: string, values: ProfileFormValues) {
  const now = new Date().toISOString();
  const { error } = await client.from("profiles").upsert({
    user_id: userId,
    full_name: values.fullName,
    preferred_name: values.preferredName,
    gender: values.gender,
    birthdate: values.birthdate === "" ? null : values.birthdate,
    onboarded_at: now,
    updated_at: now,
  });
  if (error) throw new Error(error.message);
}

/** Uploads the file, points the profile at it, then removes the previous picture. */
export async function uploadAvatar(
  client: SupabaseClient,
  userId: string,
  file: File,
  previousPath: string | null,
): Promise<{ avatarPath: string; avatarUrl: string }> {
  const path = avatarPathFor(userId, file.type);
  const bucket = client.storage.from(AVATAR_BUCKET);

  const uploaded = await bucket.upload(path, file, { contentType: file.type, upsert: false });
  if (uploaded.error) throw new Error(uploaded.error.message);

  const { error } = await client
    .from("profiles")
    .upsert({ user_id: userId, avatar_path: path, updated_at: new Date().toISOString() });
  if (error) {
    await bucket.remove([path]); // do not leave an orphan behind
    throw new Error(error.message);
  }

  if (previousPath) await bucket.remove([previousPath]).catch(() => undefined);
  return { avatarPath: path, avatarUrl: urlFor(client, path) as string };
}

export async function removeAvatar(client: SupabaseClient, userId: string, path: string) {
  const { error } = await client
    .from("profiles")
    .upsert({ user_id: userId, avatar_path: null, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
  await client.storage.from(AVATAR_BUCKET).remove([path]).catch(() => undefined);
}

/** "Skip for now": remember we asked, so they are not sent to onboarding at every sign-in. */
export async function skipOnboarding(client: SupabaseClient, userId: string) {
  const now = new Date().toISOString();
  const { error } = await client
    .from("profiles")
    .upsert({ user_id: userId, onboarded_at: now, updated_at: now });
  if (error) throw new Error(error.message);
}
