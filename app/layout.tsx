/* eslint-disable @next/next/no-page-custom-font -- App Router loads the approved fonts once in the root layout. */
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Providers } from "./providers";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { PersistentStatus } from "@/components/persistent-status";
import { ScrollMotion } from "@/components/scroll-motion";

export const metadata: Metadata = {
  title: { default: "Augur | Signal Console", template: "%s | Augur" },
  description: "Opt-in oracle protection with fixed-point Reactive inference and verifiable cross-chain evidence.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600&family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0,0&family=Sora:wght@400;500;600&display=swap" />
      </head>
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <Providers>
          <div className="isolate min-h-screen bg-[var(--bg-deep)] text-[var(--ink)]">
            <ScrollMotion />
            <SiteNav />
            <PersistentStatus />
            <main id="main-content" className="relative z-10 pb-24 pt-24">{children}</main>
            <SiteFooter />
          </div>
        </Providers>
      </body>
    </html>
  );
}
