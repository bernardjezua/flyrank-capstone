import { z } from "zod";

import { isIsoDate, toIso } from "@/lib/dates";

/** Pure profile rules, shared by the forms and the tests. Nothing here touches the network. */

export const GENDERS = ["male", "female", "prefer_not_to_say"] as const;
export type Gender = (typeof GENDERS)[number];
export const GENDER_LABEL: Record<Gender, string> = {
  male: "Male",
  female: "Female",
  prefer_not_to_say: "Prefer not to say",
};

/** Empty is fine (it is optional); otherwise a real calendar date, in the past, after 1900. */
export function isValidBirthdate(value: string, today = toIso(new Date())): boolean {
  if (value === "") return true;
  return isIsoDate(value) && value <= today && value >= "1900-01-01";
}

export const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Enter your full name")
    .max(100, "Keep your name under 100 characters"),
  preferredName: z
    .string()
    .trim()
    .min(1, "Tell us what to call you")
    .max(60, "Keep it under 60 characters"),
  gender: z.enum(GENDERS),
  birthdate: z.string().refine((v) => isValidBirthdate(v), "Enter a real date in the past"),
});
export type ProfileFormValues = z.infer<typeof profileSchema>;

export const AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_BUCKET = "avatars";

export type Profile = {
  /** False until the row has been read, so the UI does not flash "no name". */
  loaded: boolean;
  /** Has finished (or saved) onboarding at least once. */
  onboarded: boolean;
  fullName: string | null;
  preferredName: string | null;
  gender: Gender | null;
  /** "YYYY-MM-DD" or null. */
  birthdate: string | null;
  avatarPath: string | null;
  avatarUrl: string | null;
};

export const EMPTY_PROFILE: Profile = {
  loaded: false,
  onboarded: false,
  fullName: null,
  preferredName: null,
  gender: null,
  birthdate: null,
  avatarPath: null,
  avatarUrl: null,
};

/** The first word of a full name: a sensible starting point for "what should we call you". */
export function suggestPreferredName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? "";
}

/** Why this file cannot be used as a picture, or null if it can. */
export function validateAvatar(file: { type: string; size: number }): string | null {
  if (!(AVATAR_TYPES as readonly string[]).includes(file.type)) {
    return "Choose a PNG, JPEG or WebP image.";
  }
  if (file.size > AVATAR_MAX_BYTES) {
    return "That image is over 2 MB. Choose a smaller one.";
  }
  return null;
}

/** "Ada Lovelace" gives "AL", "ada" gives "A", and with no name the email's first letter. */
export function initialsOf(name: string | null, email: string): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  if (words.length === 1) return words[0][0].toUpperCase();
  return (email.trim()[0] ?? "?").toUpperCase();
}

/** What to call the person: their preferred name, else their full name's first word, else the email's local part. */
export function greetingName(
  profile: Pick<Profile, "preferredName" | "fullName">,
  email: string,
): string {
  return (
    profile.preferredName?.trim() ||
    suggestPreferredName(profile.fullName ?? "") ||
    email.split("@")[0] ||
    "there"
  );
}

const EXTENSION: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

/** A fresh path per upload, so a changed picture is never served from a stale cache. */
export function avatarPathFor(userId: string, type: string, stamp = Date.now()): string {
  return `${userId}/avatar-${stamp}.${EXTENSION[type] ?? "png"}`;
}
