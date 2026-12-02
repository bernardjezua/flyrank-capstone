import type { Metadata } from "next";

import { ChatWorkspace } from "@/components/chat/chat-workspace";

export const metadata: Metadata = {
  title: "Sprint Assistant",
  description: "Ask Sprint Assistant to help scope, plan and review a sprint.",
};

export default function ChatPage() {
  return (
    <>
      <h1 className="sr-only">Sprint Assistant</h1>
      <ChatWorkspace />
    </>
  );
}
