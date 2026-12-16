import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ConvexClientProvider } from "./ConvexClientProvider";
import { Navigation } from "@/components/navigation";
import { FirebaseAuthStateProvider } from "@/components/firebase-auth-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AutoMessage - AI-Powered Messaging & Scheduling",
  description: "Automated messaging and appointment scheduling with AI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <FirebaseAuthStateProvider>
          <ConvexClientProvider>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
            >
              Skip to main content
            </a>
            <Navigation />
            <main id="main-content" className="flex-1">{children}</main>
          </ConvexClientProvider>
        </FirebaseAuthStateProvider>
{/* impeccable-live-start */}
<script src="http://localhost:8400/live.js?token=faddc0c0-4e06-4509-b811-de868b8caade"></script>
{/* impeccable-live-end */}
</body>
    </html>
  );
}
