import type { Metadata } from "next";

import { AccountPanel } from "@/components/auth/account-panel";
import { PageHeader } from "@/components/page-header";
import { SettingsTabs } from "@/components/settings/settings-tabs";

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <>
      <PageHeader title="Settings" description="Your profile, sign-in and account" />
      <SettingsTabs current="profile" />
      <AccountPanel />
    </>
  );
}
