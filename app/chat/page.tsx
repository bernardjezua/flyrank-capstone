import type { Metadata } from "next";

import { Chat } from "@/components/chat/chat";

export const metadata: Metadata = {
  title: "Chat",
  description: "Ask Sprintwise Coach to help scope, plan and review a sprint.",
};

export default function ChatPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold">Sprint coach</h1>
      <Chat />
    </div>
  );
}
