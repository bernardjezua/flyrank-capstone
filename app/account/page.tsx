import type { Metadata } from "next";

import { AccountPanel } from "@/components/auth/account-panel";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <>
      <PageHeader title="Account" description="Sign out or delete your account" />
      <AccountPanel />
    </>
  );
}
