/**
 * Turns whatever useChat's `error` holds into something a person can act on.
 * The error's message is the raw response body for HTTP failures (our route
 * sends `{ "error": "..." }`), our own text for stream errors, and the browser's
 * for a dead connection, so we classify by those few shapes.
 */

export type ChatErrorKind = "offline" | "rate-limit" | "unavailable" | "interrupted" | "generic";

export type ChatErrorInfo = {
  kind: ChatErrorKind;
  title: string;
  /** What happened and what to do, in one sentence. */
  detail: string;
};

function messageOf(error: Error): string {
  try {
    const parsed: unknown = JSON.parse(error.message);
    if (typeof parsed === "object" && parsed !== null && "error" in parsed && typeof parsed.error === "string") {
      return parsed.error;
    }
  } catch {
    // Not JSON: use the message as is.
  }
  return error.message;
}

export function describeChatError(
  error: Error,
  { online, partial }: { online: boolean; partial: boolean },
): ChatErrorInfo {
  const message = messageOf(error);
  // A reply that had started and then stopped is a different story from one that never began.
  const cut = partial ? "The reply was cut off. " : "";

  if (!online || /failed to fetch|load failed|networkerror/i.test(message)) {
    return {
      kind: "offline",
      title: "You appear to be offline",
      detail: `${cut}Check your connection, then retry.`,
    };
  }
  if (/too many requests|rate.?limit|quota/i.test(message)) {
    return {
      kind: "rate-limit",
      title: "The assistant is busy",
      detail: `${cut}Too many requests right now. Wait a few seconds, then retry.`,
    };
  }
  if (/not configured|unavailable|overloaded/i.test(message)) {
    return {
      kind: "unavailable",
      title: "The assistant is unavailable",
      detail: `${cut}The model can't take requests right now. Try again in a moment.`,
    };
  }
  if (/terminated|network error|aborted|interrupted|dropped|incomplete/i.test(message)) {
    return {
      kind: "interrupted",
      title: "The connection dropped",
      detail: `${cut}Retry to get the full answer.`,
    };
  }
  return {
    kind: "generic",
    title: "Couldn't get a reply",
    detail: `${cut}Something went wrong on our side. Retry in a moment.`,
  };
}

/** The server answered 401: the free trial is used up. Handled by the sign-in prompt, not a retry. */
export function isTrialOver(error: Error): boolean {
  return /trial_exhausted|free trial is over/i.test(error.message);
}
