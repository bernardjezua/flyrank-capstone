import type { Metadata, Viewport } from "next";
import { Figtree, Space_Grotesk } from "next/font/google";
import { Suspense } from "react";

import { AuthProvider } from "@/components/auth/auth-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

import "./globals.css";

// Body face. Stands in for Proxima Nova, which is not on Google Fonts; the
// --font-sans stack in globals.css prefers a "proxima-nova" Adobe Fonts kit.
const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

// Display face for headings, numerals and the wordmark.
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

// On Android the on-screen keyboard shrinks the page, so the chat input stays
// visible above it instead of being covered. (iOS Safari ignores this.)
export const viewport: Viewport = { interactiveWidget: "resizes-content" };

export const metadata: Metadata = {
  title: {
    default: "Sprintwise | Track Your Sprints, Rank Your Progress",
    template: "%s | Sprintwise",
  },
  description:
    "Sprintwise is a personal site for planning and tracking your work sprints on a simple board",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${figtree.variable} ${spaceGrotesk.variable}`}>
      <head>
        {/* Without JavaScript nothing can reveal content on scroll, so show it all. */}
        <noscript>
          <style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style>
        </noscript>
      </head>
      <body className="flex min-h-dvh flex-col">
        <AuthProvider>
          <a
            href="#main"
            className="sr-only rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50"
          >
            Skip to content
          </a>
          <SiteHeader />
          <main id="main" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <Suspense>
            <SiteFooter />
          </Suspense>
        </AuthProvider>
      </body>
    </html>
  );
}
