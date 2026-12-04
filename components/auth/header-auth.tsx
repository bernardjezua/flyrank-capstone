"use client";

import Link from "next/link";

import { useAuth } from "@/components/auth/auth-provider";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * The auth part of the header, for the bar and for the mobile menu.
 * Visitors get "Sign in" and the demo; members get a link to their account.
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
    const initial = (auth.email[0] ?? "?").toUpperCase();
    return (
      <Link
        href="/account"
        onClick={onNavigate}
        aria-label={`Account, signed in as ${auth.email}`}
        className={cn(buttonVariants({ variant: "outline", size: stacked ? "default" : "sm" }), wide)}
      >
        <span
          aria-hidden
          className="flex size-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground"
        >
          {initial}
        </span>
        Account
      </Link>
    );
  }

  return (
    <>
      {auth.status === "visitor" && (
        <Link
          href="/login"
          onClick={onNavigate}
          className={cn(buttonVariants({ variant: "outline", size: stacked ? "default" : "sm" }), wide)}
        >
          Sign in
        </Link>
      )}
      <Link
        href="/chat"
        onClick={onNavigate}
        className={cn(buttonVariants({ variant: "highlight", size: stacked ? "default" : "sm" }), wide)}
      >
        Try the demo
      </Link>
    </>
  );
}
