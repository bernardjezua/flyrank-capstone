import type { Metadata } from "next";

import { Chat } from "@/components/chat/chat";
import { Container } from "@/components/container";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Sprint coach",
  description: "Ask Sprintwise Coach to help scope, plan and review a sprint.",
};

export default function ChatPage() {
  return (
    <>
      <PageHeader
        title="Sprint coach"
        description="Describe the work and get a plan you can edit. Replies are generated live."
      />
      <Container className="py-8">
        <Chat className="h-[calc(100dvh-22rem)] min-h-[28rem] max-w-3xl" />
      </Container>
    </>
  );
}
