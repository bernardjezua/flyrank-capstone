import type { Metadata } from "next";

import { AuthPage } from "@/components/auth/auth-layout";

export const metadata: Metadata = { title: "Get started" };

export default function SignupPage() {
  return <AuthPage mode="signup" />;
}
