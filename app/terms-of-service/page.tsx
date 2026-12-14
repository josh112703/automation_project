import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileCheck2, MessageSquare } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service | AutoMessage",
  description: "Terms for using the AutoMessage messaging and scheduling service.",
};

const sections = [
  {
    title: "Acceptance",
    body: [
      "By creating an account or using AutoMessage, you agree to these Terms of Service and any applicable provider terms. If you use the service for an organization, you confirm that you are authorized to accept these terms on its behalf.",
    ],
  },
  {
    title: "Accounts and security",
    body: [
      "You are responsible for maintaining the security of your account and for activity performed through it. Provide accurate information and keep your sign-in credentials confidential.",
      "You must notify the service operator if you discover unauthorized access or use. We may suspend access to protect the service, users, or third-party providers.",
    ],
  },
  {
    title: "Acceptable use",
    body: [
      "You may use the service only for lawful purposes and in accordance with the rules of any messaging, calendar, authentication, AI, or social platform you connect.",
      "You must not use AutoMessage to send spam, harassing or deceptive messages, malware, unlawful content, or messages without the required consent or permissions.",
      "You may not attempt to bypass security controls, disrupt the service, reverse engineer protected systems, exceed permitted API use, or access another user's data.",
    ],
  },
  {
    title: "Connected services",
    body: [
      "Google Calendar and Meta integrations require you to grant the permissions shown during authorization. You remain responsible for the data and accounts you choose to connect.",
      "Availability and behavior may be affected by changes, outages, permissions, or policies of third-party providers. We are not responsible for a provider's failure or for data it does not make available.",
    ],
  },
  {
    title: "AI-assisted output",
    body: [
      "AI-generated replies and scheduling suggestions may be inaccurate or incomplete. You are responsible for reviewing and supervising automated responses, especially for customer commitments and appointment details.",
      "Do not rely on the service as professional, medical, legal, financial, or emergency advice. Configure templates and business information carefully and do not ask the service to make decisions beyond your authority.",
    ],
  },
  {
    title: "Content and intellectual property",
    body: [
      "You retain rights to the content you submit. You grant the service the permissions needed to process that content to operate and improve the features you use.",
      "AutoMessage, its interface, software, and branding are protected by applicable intellectual-property laws. No rights are granted except the limited right to use the service under these terms.",
    ],
  },
  {
    title: "Disclaimers and limitation",
    body: [
      "The service is provided \"as is\" and \"as available,\" to the maximum extent permitted by law, without warranties of uninterrupted availability, accuracy, merchantability, or fitness for a particular purpose.",
      "To the maximum extent permitted by law, the service operator is not liable for indirect, incidental, special, consequential, or lost-profit damages arising from your use of the service.",
    ],
  },
  {
    title: "Termination",
    body: [
      "You may stop using the service and revoke integrations at any time. We may suspend or terminate access for violations, security risks, unlawful use, or continued inability to operate a connected provider.",
      "Sections that by their nature should survive termination remain effective, including ownership, disclaimers, liability limitations, and dispute provisions.",
    ],
  },
];

export default function TermsOfServicePage() {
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
            <FileCheck2 className="h-6 w-6" />
          </div>
          <p className="mb-2 text-xs font-mono uppercase tracking-wider text-muted-foreground">
            Legal
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Terms of Service</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            These terms govern your use of AutoMessage and its messaging and scheduling features.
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
            <h2 className="text-lg font-semibold">Questions</h2>
            <p className="mt-4 text-sm leading-7 text-muted-foreground">
              For questions about these terms, contact the organization that operates your AutoMessage account or use the support details supplied for this service.
            </p>
          </section>
        </div>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 text-sm">
          <div className="flex items-center gap-2 font-medium">
            <MessageSquare className="h-4 w-4" />
            AutoMessage
          </div>
          <div className="flex flex-wrap gap-5">
            <Link href="/privacy-policy" className="text-muted-foreground hover:text-foreground">Privacy Policy</Link>
            <Link href="/faq" className="text-muted-foreground hover:text-foreground">FAQ</Link>
          </div>
        </footer>
      </article>
    </div>
  );
}
