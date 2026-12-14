import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CircleHelp, MessageSquare } from "lucide-react";

export const metadata: Metadata = {
  title: "FAQ | AutoMessage",
  description: "Answers to common questions about AutoMessage integrations and scheduling.",
};

const faqs = [
  ["What does AutoMessage do?", "AutoMessage helps businesses answer incoming messages and schedule appointments. It supports keyword templates, AI-assisted responses, Google Calendar availability, and connections to eligible Facebook and Instagram accounts."],
  ["Do I need separate Facebook and Google accounts?", "You need an account to sign in to AutoMessage. Connecting Facebook Messenger or Instagram is separate from sign-in, and connecting Google Calendar is also separate. You authorize each integration in Settings."],
  ["How do I connect Facebook or Instagram?", "Open Settings, choose Connect Facebook Page, and approve the requested Meta permissions. Eligible linked Instagram Business accounts are included by the same connection. If no Page appears, confirm Page access and that the Instagram account is linked to an eligible Facebook Page."],
  ["How do I connect Google Calendar?", "Open Settings and choose Connect Google Calendar. Sign in with the Google account that owns or manages the calendar you want to use, review the permissions, and approve access."],
  ["Can I disconnect an integration?", "Yes. Open Settings, find the connected Facebook Page or Google Calendar, and choose Disconnect. You can also revoke app access from the provider's account security settings."],
  ["How are appointments checked?", "AutoMessage compares the configured operating hours and appointment duration with events in the connected primary Google Calendar. If the calendar or OAuth connection is unavailable, scheduling should not be confirmed."],
  ["Does AI always give the right answer?", "No. AI-assisted replies can be incomplete or incorrect. Review templates and business information, test conversations in Simulator, and supervise automated replies before relying on them for customer commitments."],
  ["How is my account protected?", "Authentication is handled through Firebase. Sensitive OAuth credentials are protected on the server and account integration tokens are hashed or encrypted as implemented by the service. Keep account credentials private."],
  ["How do I request deletion of my data?", "Visit the Data Deletion page for instructions. Disconnect integrations first, then request deletion of the account and associated application data through the service operator."],
];

export default function FAQPage() {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-transparent">
      <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to AutoMessage
        </Link>
        <header className="mb-8 rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <CircleHelp className="h-6 w-6" />
          </div>
          <p className="mb-2 text-xs font-mono uppercase tracking-wider text-muted-foreground">Help</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Frequently Asked Questions</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Setup, integrations, scheduling, security, and account privacy.
          </p>
        </header>
        <div className="space-y-3">
          {faqs.map(([question, answer], index) => (
            <details key={question} className="group rounded-xl border border-border bg-card px-5 py-4 shadow-sm open:py-5">
              <summary className="cursor-pointer list-none text-sm font-semibold text-foreground marker:hidden">
                <span className="mr-2 font-mono text-xs text-primary">{String(index + 1).padStart(2, "0")}</span>
                {question}
              </summary>
              <p className="mt-3 pl-8 text-sm leading-7 text-muted-foreground">{answer}</p>
            </details>
          ))}
        </div>
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 text-sm">
          <div className="flex items-center gap-2 font-medium"><MessageSquare className="h-4 w-4" /> AutoMessage</div>
          <div className="flex flex-wrap gap-5">
            <Link href="/contact" className="text-muted-foreground hover:text-foreground">Contact</Link>
            <Link href="/data-deletion" className="text-muted-foreground hover:text-foreground">Data Deletion</Link>
          </div>
        </footer>
      </article>
    </div>
  );
}
