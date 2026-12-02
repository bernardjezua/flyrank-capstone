import type { Metadata } from "next";
import { Figtree, Playfair_Display } from "next/font/google";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

import "./globals.css";

// Body face. Stands in for Proxima Nova, which is not on Google Fonts; the
// --font-sans stack in globals.css prefers a "proxima-nova" Adobe Fonts kit.
const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

// Display face for headings.
const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Sprintwise: track your sprints",
    template: "%s | Sprintwise",
  },
  description:
    "Sprintwise is a personal site for planning and tracking your work sprints on a simple board",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${figtree.variable} ${playfair.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 outline-none"
        >
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
