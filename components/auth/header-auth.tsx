"use client";

import Link from "next/link";

import { useAuth } from "@/components/auth/auth-provider";
import { Avatar } from "@/components/auth/avatar";
import { greetingName } from "@/lib/profile";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * The auth part of the header, for the bar and for the mobile menu.
 * Visitors get "Sign in" and "Get started" (just the demo when accounts are not set up); members get a link to their account.
 */
export function HeaderAuth({
  onNavigate,
  stacked = false,
}: {
  onNavigate?: () => void;
  stacked?: boolean;
}) {
  const auth = useAuth();
  const wide = stacked ? "w-full" : undefined;

  if (auth.status === "loading") {
    // Reserve the space so the header does not jump when the session is known.
    return <span aria-hidden className={cn("inline-block h-8", stacked ? "h-10" : "w-24")} />;
  }

  if (auth.status === "member") {
    const name = greetingName(auth.profile, auth.email);
    return (
      <Link
        href="/account"
        onClick={onNavigate}
        aria-label={`Account for ${name}, signed in as ${auth.email}`}
        className={cn(buttonVariants({ variant: "outline", size: stacked ? "default" : "sm" }), wide)}
      >
        <Avatar
          src={auth.profile.avatarUrl}
          name={auth.profile.fullName ?? auth.profile.preferredName}
          email={auth.email}
          className="size-6 text-xs"
        />
        <span className="max-w-32 truncate">{name}</span>
      </Link>
    );
  }

  const size = stacked ? "default" : "sm";
  if (auth.status === "visitor") {
    return (
      <>
        <Link href="/login" onClick={onNavigate} className={cn(buttonVariants({ variant: "outline", size }), wide)}>
          Sign in
        </Link>
        <Link href="/signup" onClick={onNavigate} className={cn(buttonVariants({ variant: "highlight", size }), wide)}>
          Get started
        </Link>
      </>
    );
  }

  // No Supabase project configured: the app is the demo.
  return (
    <Link href="/chat" onClick={onNavigate} className={cn(buttonVariants({ variant: "highlight", size }), wide)}>
      Try the demo
    </Link>
  );
}
