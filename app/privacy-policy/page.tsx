import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, MessageSquare, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy | AutoMessage",
  description: "How AutoMessage collects, uses, and protects information.",
};

const sections = [
  {
    title: "Information we collect",
    body: [
      "When you create an account, we collect the account information you provide, such as your name and email address, and authentication information supplied by Firebase or a connected sign-in provider.",
      "To provide the service, we process messages and related conversation data, templates, business settings, appointments, and integration identifiers. This may include customer names or contact details supplied through a connected messaging channel.",
      "When you connect Google Calendar or Meta services, we receive authorization tokens and account data needed to operate those integrations. We also receive limited technical and usage information required to secure and operate the application.",
    ],
  },
  {
    title: "How we use information",
    body: [
      "We use account and application data to authenticate users, provide messaging automation, match templates, generate AI-assisted replies, check availability, create appointments, and maintain and improve the service.",
      "Google Calendar data is used only to check and manage scheduling in connection with the features you enable. Meta messaging data is used to receive and send messages for the Pages and accounts you authorize.",
      "We may use data to prevent abuse, troubleshoot failures, comply with legal obligations, and enforce these terms.",
    ],
  },
  {
    title: "Data sharing",
    body: [
      "We share data with service providers that help operate AutoMessage, including authentication, database, hosting, AI, Google Calendar, and Meta infrastructure providers, only as needed to provide the service.",
      "We do not sell personal information. We may disclose information if reasonably necessary to protect people or property, investigate misuse, comply with law, or complete a merger or transfer.",
    ],
  },
  {
    title: "Storage and security",
    body: [
      "Information is stored using the application's authenticated cloud services and access controls. OAuth refresh tokens and other sensitive credentials are protected using the storage and encryption mechanisms implemented by the service.",
      "No internet or storage system is completely secure. You should keep account credentials confidential and use only accounts you are authorized to connect.",
    ],
  },
  {
    title: "Data retention and deletion",
    body: [
      "We retain account and application data while your account is active or as needed to provide the service and meet operational, legal, or security requirements.",
      "You may delete or disconnect supported integrations from Settings and request account or data deletion through the support contact made available by the service operator.",
    ],
  },
  {
    title: "Your choices",
    body: [
      "You can update some profile and business settings from within the app. You may revoke Google or Meta permissions through those providers and disconnect integrations where supported.",
      "If you receive an email or app verification notice, complete the requested verification. To ask about access, correction, deletion, or privacy choices, contact the AutoMessage service operator.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-transparent">
      <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to AutoMessage
        </Link>

        <header className="mb-8 rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <p className="mb-2 text-xs font-mono uppercase tracking-wider text-muted-foreground">
            Legal
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Privacy Policy</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            This policy explains how AutoMessage handles information when you use the application.
          </p>
          <p className="mt-4 text-xs text-muted-foreground">Effective December 14, 2026</p>
        </header>

        <div className="space-y-4">
          {sections.map((section, index) => (
            <section key={section.title} className="rounded-xl border border-border bg-card p-6 sm:p-8">
              <h2 className="text-lg font-semibold">
                <span className="mr-2 font-mono text-xs text-primary">{String(index + 1).padStart(2, "0")}</span>
                {section.title}
              </h2>
              <div className="mt-4 space-y-3">
                {section.body.map((paragraph) => (
                  <p key={paragraph} className="text-sm leading-7 text-muted-foreground">
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ))}

          <section className="rounded-xl border border-border bg-card p-6 sm:p-8">
            <h2 className="text-lg font-semibold">Questions or requests</h2>
            <p className="mt-4 text-sm leading-7 text-muted-foreground">
              For privacy questions or data requests, contact the organization that operates your AutoMessage account or use the support details supplied for this service.
            </p>
          </section>
        </div>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 text-sm">
          <div className="flex items-center gap-2 font-medium">
            <MessageSquare className="h-4 w-4" />
            AutoMessage
          </div>
          <div className="flex flex-wrap gap-5">
            <Link href="/cookie-policy" className="text-muted-foreground hover:text-foreground">Cookie Policy</Link>
            <Link href="/data-deletion" className="text-muted-foreground hover:text-foreground">Data Deletion</Link>
            <Link href="/terms-of-service" className="text-muted-foreground hover:text-foreground">Terms of Service</Link>
          </div>
        </footer>
      </article>
    </div>
  );
}
