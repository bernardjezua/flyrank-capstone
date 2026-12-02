"use client";

import { Component, type ReactNode } from "react";

import { ToolErrorCard } from "@/components/chat/sprint-health-card";

/**
 * A tool result that does not match its contract (a bad deploy, an old saved
 * chat, a model that went off script) must cost one card, not the whole chat.
 */
export class ToolBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <ToolErrorCard
          title="Couldn't show this result"
          detail="The tool returned data in a shape the app doesn't understand. Ask again to run it fresh."
        />
      );
    }
    return this.props.children;
  }
}
