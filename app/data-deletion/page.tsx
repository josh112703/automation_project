import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, DatabaseZap, MessageSquare } from "lucide-react";

export const metadata: Metadata = {
  title: "Data Deletion | AutoMessage",
  description: "Instructions for disconnecting integrations and requesting deletion of AutoMessage data.",
};

export default function DataDeletionPage() {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-transparent">
      <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to AutoMessage
        </Link>
        <header className="mb-8 rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <DatabaseZap className="h-6 w-6" />
          </div>
          <p className="mb-2 text-xs font-mono uppercase tracking-wider text-muted-foreground">Privacy</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Data Deletion</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            How to disconnect provider integrations and request deletion of your account data.
          </p>
          <p className="mt-4 text-xs text-muted-foreground">Effective December 14, 2026</p>
        </header>
        <div className="space-y-4">
          {[
            ["1. Disconnect integrations", "Sign in, open Settings, and disconnect every Facebook Page and Google Calendar connection. You should also revoke AutoMessage access in your Facebook and Google account security settings."],
            ["2. Submit a deletion request", "Send a deletion request to the AutoMessage service operator for the account. Include the sign-in email and the exact Facebook or Google account identifiers used for integrations, if applicable. Do not include passwords or OAuth tokens."],
            ["3. Request verification", "The operator may verify account ownership before processing the request. The operator should confirm completion by email and explain any legal or security records that must be retained."],
            ["What is deleted", "A completed request should delete or anonymize the account, templates, settings, messages, appointments, integration connections, and stored provider tokens where legally and technically permissible. Limited records may be retained when required for security, fraud prevention, accounting, or legal obligations."],
          ].map(([title, body]) => (
            <section key={title} className="rounded-xl border border-border bg-card p-6 sm:p-8">
              <h2 className="text-lg font-semibold">{title}</h2>
              <p className="mt-4 text-sm leading-7 text-muted-foreground">{body}</p>
            </section>
          ))}
        </div>
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 text-sm">
          <div className="flex items-center gap-2 font-medium"><MessageSquare className="h-4 w-4" /> AutoMessage</div>
          <div className="flex gap-5">
            <Link href="/privacy-policy" className="text-muted-foreground hover:text-foreground">Privacy Policy</Link>
            <Link href="/contact" className="text-muted-foreground hover:text-foreground">Contact</Link>
          </div>
        </footer>
      </article>
    </div>
  );
}
