import Link from "next/link";

import { Container } from "@/components/container";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "profile", href: "/account", label: "Profile and account" },
  { id: "preferences", href: "/settings", label: "Preferences" },
] as const;

/** The two pages of "your settings", side by side. Rendered by each page, so `current` is known on the server. */
export function SettingsTabs({ current }: { current: (typeof TABS)[number]["id"] }) {
  return (
    <div className="border-b border-hairline bg-card">
      <Container>
        <nav aria-label="Settings" className="-mb-px flex gap-1 overflow-x-auto">
          {TABS.map((tab) => (
            <Link
              key={tab.id}
              href={tab.href}
              aria-current={tab.id === current ? "page" : undefined}
              className={cn(
                "shrink-0 border-b-2 px-3 py-3 text-sm font-semibold transition-colors",
                tab.id === current
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      </Container>
    </div>
  );
}
