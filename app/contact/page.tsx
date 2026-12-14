import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, LifeBuoy, MessageSquare } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact & Support | AutoMessage",
  description: "Get help with AutoMessage accounts, integrations, privacy, and security.",
};

export default function ContactPage() {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-transparent">
      <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to AutoMessage
        </Link>
        <header className="mb-8 rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <LifeBuoy className="h-6 w-6" />
          </div>
          <p className="mb-2 text-xs font-mono uppercase tracking-wider text-muted-foreground">Support</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Contact &amp; Support</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Use this page to identify the right help route for account, integration, privacy, or security requests.
          </p>
        </header>
        <div className="grid gap-4 sm:grid-cols-2">
          <section className="rounded-xl border border-border bg-card p-6">
            <h2 className="font-semibold">Account help</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              For sign-in, verification, or password issues, use the login and profile flows.
            </p>
            <Link href="/forgot-password" className="mt-4 inline-flex text-sm font-medium text-primary hover:underline">Reset password</Link>
          </section>
          <section className="rounded-xl border border-border bg-card p-6">
            <h2 className="font-semibold">Integration help</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              For Facebook, Instagram, or Google Calendar connection problems, open Settings and review the connection status.
            </p>
            <Link href="/settings" className="mt-4 inline-flex text-sm font-medium text-primary hover:underline">Open Settings</Link>
          </section>
          <section className="rounded-xl border border-border bg-card p-6">
            <h2 className="font-semibold">Privacy requests</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">Review how data is handled or submit a deletion request.</p>
            <div className="mt-4 flex flex-wrap gap-4 text-sm font-medium">
              <Link href="/privacy-policy" className="text-primary hover:underline">Privacy Policy</Link>
              <Link href="/data-deletion" className="text-primary hover:underline">Data Deletion</Link>
            </div>
          </section>
          <section className="rounded-xl border border-border bg-card p-6">
            <h2 className="font-semibold">General questions</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">Read setup and feature answers in the FAQ before making a support request.</p>
            <Link href="/faq" className="mt-4 inline-flex text-sm font-medium text-primary hover:underline">Open FAQ</Link>
          </section>
        </div>
        <footer className="mt-8 flex items-center gap-2 border-t border-border pt-6 text-sm font-medium">
          <MessageSquare className="h-4 w-4" /> AutoMessage
        </footer>
      </article>
    </div>
  );
}
