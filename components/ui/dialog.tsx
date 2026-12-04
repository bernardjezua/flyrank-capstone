"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Dialog } from "@base-ui/react/dialog";
import { useRef, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { StatefulButton, useRunStatus } from "@/components/ui/stateful-button";

/*
 * Modals. Base UI supplies the behavior: focus moves in, is trapped, returns to
 * the trigger on close, Escape closes, and the page behind is inert. We supply
 * the look. Both share one backdrop and card.
 */

const backdrop =
  "fixed inset-0 z-50 bg-deep/50 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0";
const popup =
  "fixed top-1/2 left-1/2 z-50 flex w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-xl outline-none transition-[opacity,scale] duration-200 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0";

/** A general modal: a title, some content, and a way out. */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className={backdrop} />
        <Dialog.Popup className={popup}>
          <Dialog.Title className="font-heading text-xl">{title}</Dialog.Title>
          {description && (
            <Dialog.Description className="text-sm text-muted-foreground">
              {description}
            </Dialog.Description>
          )}
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/**
 * "Are you sure?" for anything that cannot be undone. It is an alert dialog:
 * clicking outside does not dismiss it, and Cancel takes the first focus so
 * Enter never deletes by accident.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  busy = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  /** May be async. Returning `false` (or throwing) keeps the dialog open and offers a retry. */
  onConfirm: () => void | boolean | Promise<void | boolean>;
  busy?: boolean;
}) {
  const { status, run } = useRunStatus();
  const cancelRef = useRef<HTMLButtonElement>(null);
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className={backdrop} />
        <AlertDialog.Popup className={popup} initialFocus={cancelRef}>
          <AlertDialog.Title className="font-heading text-xl">{title}</AlertDialog.Title>
          <AlertDialog.Description className="text-sm text-muted-foreground">
            {description}
          </AlertDialog.Description>
          <div className="flex flex-wrap justify-end gap-3 pt-1">
            <AlertDialog.Close
              ref={cancelRef}
              render={<Button type="button" variant="outline" />}
            >
              Cancel
            </AlertDialog.Close>
            <StatefulButton
              variant="destructive"
              status={status}
              disabled={busy}
              labels={{ idle: confirmLabel, loading: "Working…", success: "Done", error: "Try again" }}
              onClick={async () => {
                if (await run(async () => onConfirm())) onOpenChange(false);
              }}
            />
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
