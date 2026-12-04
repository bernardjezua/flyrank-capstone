"use client";

import { useState } from "react";

import { initialsOf } from "@/lib/profile";
import { cn } from "@/lib/utils";

/**
 * A round profile picture, or the person's initials when there is none (or it fails
 * to load). It is decorative: the person's name is always written next to it.
 */
export function Avatar({
  src,
  name,
  email,
  className,
}: {
  src: string | null;
  name: string | null;
  email: string;
  className?: string;
}) {
  // Keyed by src so a new picture gets a fresh chance after an earlier one failed.
  return <AvatarFace key={src ?? "none"} src={src} name={name} email={email} className={className} />;
}

function AvatarFace({
  src,
  name,
  email,
  className,
}: {
  src: string | null;
  name: string | null;
  email: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-sm font-semibold text-primary-foreground",
        className,
      )}
    >
      {src && !failed ? (
        // A user-uploaded picture at an arbitrary Supabase URL: next/image would need the host configured.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" onError={() => setFailed(true)} className="size-full object-cover" />
      ) : (
        initialsOf(name, email)
      )}
    </span>
  );
}
