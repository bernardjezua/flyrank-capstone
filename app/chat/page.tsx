import type { Metadata } from "next";

import { ChatWorkspace } from "@/components/chat/chat-workspace";

export const metadata: Metadata = {
  title: "Sprint coach",
  description: "Ask Sprintwise Coach to help scope, plan and review a sprint.",
};

export default function ChatPage() {
  return (
    <>
      <h1 className="sr-only">Sprint coach</h1>
      <ChatWorkspace />
    </>
  );
}
