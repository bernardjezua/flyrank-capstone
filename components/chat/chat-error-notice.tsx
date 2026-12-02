import { RotateCw, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { ChatErrorInfo } from "@/lib/chat-errors";

/**
 * What went wrong, what happens next and exactly what will be retried (the
 * last message, not the conversation). The retry button locks while in flight.
 */
export function ChatErrorNotice({
  info,
  retrying,
  retryingMessage,
  onRetry,
}: {
  info: ChatErrorInfo;
  retrying: boolean;
  /** The message a retry will send again. */
  retryingMessage: string;
  onRetry: () => void;
}) {
  const quoted = retryingMessage.length > 60 ? `${retryingMessage.slice(0, 59).trimEnd()}…` : retryingMessage;
  return (
    <div
      role="alert"
      className="mt-4 flex items-start gap-3 rounded-2xl border border-destructive bg-card p-4 motion-safe:animate-in motion-safe:fade-in-0 duration-300"
    >
      <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-destructive" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-destructive">{info.title}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{info.detail}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <Button type="button" variant="outline" size="sm" onClick={onRetry} disabled={retrying}>
            <RotateCw aria-hidden="true" className={retrying ? "motion-safe:animate-spin" : undefined} />
            {retrying ? "Retrying…" : "Retry last message"}
          </Button>
          {quoted && <span className="min-w-0 truncate text-sm text-muted-foreground">“{quoted}”</span>}
        </div>
      </div>
    </div>
  );
}
