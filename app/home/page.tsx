import type { Metadata } from "next";

import { Dashboard } from "@/components/home/dashboard";

// Members see this at "/": the proxy rewrites there. The /home URL itself redirects.
export const metadata: Metadata = {
  title: "Home",
  robots: { index: false, follow: false },
};

export default function HomePage() {
  return <Dashboard />;
}
