import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Cookie, MessageSquare } from "lucide-react";

export const metadata: Metadata = {
  title: "Cookie Policy | AutoMessage",
  description: "Information about cookies and browser storage used by AutoMessage.",
};

export default function CookiePolicyPage() {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-transparent">
      <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to AutoMessage
        </Link>
        <header className="mb-8 rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Cookie className="h-6 w-6" />
          </div>
          <p className="mb-2 text-xs font-mono uppercase tracking-wider text-muted-foreground">Legal</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Cookie Policy</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            This page explains how AutoMessage uses cookies and browser storage.
          </p>
          <p className="mt-4 text-xs text-muted-foreground">Effective December 14, 2026</p>
        </header>
        <div className="space-y-4">
          {[
            ["Essential authentication", "Firebase Authentication and the application may use cookies or browser storage to keep you signed in, preserve authentication state, and protect sensitive flows. These technologies are necessary to provide authenticated features."],
            ["OAuth protection", "Facebook Page and Google Calendar connection flows use short-lived state cookies to validate authorization requests and prevent cross-site request forgery. These cookies are removed or expire after the OAuth flow."],
            ["Analytics and advertising", "AutoMessage is not presented as using advertising or optional analytics cookies. If optional tracking is added later, this policy will be updated before it is enabled and appropriate consent controls will be provided where required."],
            ["Managing cookies", "You can delete or block cookies through your browser settings. Blocking essential authentication or OAuth cookies may prevent sign-in or integration connections."],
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
            <Link href="/faq" className="text-muted-foreground hover:text-foreground">FAQ</Link>
          </div>
        </footer>
      </article>
    </div>
  );
}
