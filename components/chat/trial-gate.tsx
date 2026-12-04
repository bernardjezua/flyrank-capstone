"use client";

import { Lock } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { TRIAL_MESSAGES } from "@/lib/trial";

const SIGN_IN = "/login?next=/chat";

/** Replaces the composer once the free trial is used up. */
export function TrialGate() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-md sm:flex-row sm:items-center">
      <Lock aria-hidden className="size-5 shrink-0 text-primary" />
      <p className="flex-1 text-sm">
        <span className="font-semibold">You have used your {TRIAL_MESSAGES} free messages.</span> Sign in
        with an email link to keep chatting. It is free and takes a minute.
      </p>
      <Link href={SIGN_IN} className={buttonVariants()}>
        Sign in to continue
      </Link>
    </div>
  );
}

/** Shown the moment the trial runs out, so it cannot be missed. */
export function TrialModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Keep chatting with an account"
      description={`You have used your ${TRIAL_MESSAGES} free messages. Create a free account to continue. We email you a link, so there is no password.`}
    >
      <div className="flex flex-wrap justify-end gap-3 pt-1">
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className={buttonVariants({ variant: "outline" })}
        >
          Not now
        </button>
        <Link href={SIGN_IN} className={buttonVariants()}>
          Sign in or sign up
        </Link>
      </div>
    </Modal>
  );
}
