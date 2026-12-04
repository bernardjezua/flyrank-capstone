/**
 * What the assistant should call the user. The auth provider keeps it up to date
 * and the chat transport reads it when it builds each request, so the chat does
 * not need to know about accounts. Null for visitors.
 */
let preferredName: string | null = null;

export function setAssistantName(name: string | null) {
  preferredName = name?.trim() || null;
}

export function getAssistantName(): string | null {
  return preferredName;
}
