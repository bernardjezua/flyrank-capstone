import type { Metadata } from "next";
import { Suspense } from "react";

import { WelcomePanel } from "@/components/auth/welcome-panel";
import { Container } from "@/components/container";

export const metadata: Metadata = {
  title: "Welcome",
  robots: { index: false, follow: false },
};

export default function WelcomePage() {
  return (
    <Container className="flex justify-center py-8 sm:py-12">
      <div className="flex w-full max-w-lg flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl">Welcome to Sprintwise</h1>
          <p className="text-muted-foreground">
            Tell us a little about you so we can greet you properly. Everything here is optional to
            skip and you can change it later in your account.
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
          <Suspense>
            <WelcomePanel />
          </Suspense>
        </div>
      </div>
    </Container>
  );
}
