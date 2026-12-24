import type { Metadata } from "next";
import "./restored-invoice-styles.css";
import "./globals.css";
import "./overrides.css";
import "@/lib/design-system/variables.css";
import { AppErrorBoundary } from "@/components/AppErrorBoundary";

export const metadata: Metadata = {
  title: "Auto Sales | Raymond Gray",
  description: "Internal automotive parts invoice workspace.",
  icons: { icon: "/favicon.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-dvh flex flex-col">
        {/* Skip to main content link */}
        <a
          href="#main-content"
          className="skip-to-main"
        >
          Skip to main content
        </a>
        <AppErrorBoundary>{children}</AppErrorBoundary>
      </body>
    </html>
  );
}