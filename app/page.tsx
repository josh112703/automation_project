import Link from "next/link";
import { ArrowRight, Calendar, FileText, MessageSquare, Terminal } from "lucide-react";
import { LandingPreview } from "@/components/landing-preview";

const steps = [
  {
    number: "01",
    title: "Connect your channels",
    description:
      "Sign in with Facebook to link your Messenger Page and Instagram Business account, then connect your primary Google Calendar.",
  },
  {
    number: "02",
    title: "Set rules and templates",
    description:
      "Define operating hours, slot duration, keyword templates with dynamic placeholders, and custom AI instructions.",
  },
  {
    number: "03",
    title: "Test and go live",
    description:
      "Run sample conversations in the built-in simulator before incoming customer messages book directly onto your calendar.",
  },
];

const capabilities = [
  {
    icon: MessageSquare,
    title: "Messenger & Instagram",
    description:
      "Receive incoming DMs from connected Facebook Pages and linked Instagram Business accounts through one unified inbox.",
  },
  {
    icon: Calendar,
    title: "Google Calendar sync",
    description:
      "Checks your primary calendar against your configured operating hours and slot duration before confirming a booking.",
  },
  {
    icon: FileText,
    title: "Keyword templates",
    description:
      "Match common triggers instantly with reusable replies supporting {Name}, {Date}, and {Time} placeholders.",
  },
  {
    icon: Terminal,
    title: "Built-in simulator",
    description:
      "Test how templates, AI instructions, and calendar availability behave across Web, WhatsApp, Messenger, and Instagram.",
  },
];

export default function Home() {
  return (
    <div className="bg-background text-foreground">
      {/* Hero */}
      <section className="border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                Messaging &amp; Appointment Automation
              </p>
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground leading-[1.1]">
                Customer messages answered. Calendar slots booked.
              </h1>
              <p className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
                AutoMessage connects your Facebook Messenger Pages, Instagram Business
                account, and Google Calendar. Incoming inquiries are matched against your
                templates or handled by AI within your operating hours.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors bg-primary text-primary-foreground shadow hover:bg-primary/90 h-10 px-8"
                >
                  Create account
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground h-10 px-8"
                >
                  Sign in
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <LandingPreview />
            </div>
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section className="border-b border-border bg-muted/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="mb-10 max-w-xl">
            <h2 className="text-2xl font-bold tracking-tight">How it works</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Three steps from connecting OAuth accounts to automated scheduling.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map((step) => (
              <div
                key={step.number}
                className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-2.5"
              >
                <span className="font-mono text-xs text-primary font-semibold">
                  {step.number}
                </span>
                <h3 className="text-base font-semibold text-foreground">
                  {step.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="mb-10 max-w-xl">
            <h2 className="text-2xl font-bold tracking-tight">
              Built for real scheduling workflows
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Every piece maps directly to your dashboard, templates, and settings.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-border border border-border rounded-xl overflow-hidden shadow-sm">
            {capabilities.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-card p-6 sm:p-8 space-y-3"
                >
                  <div className="flex items-center gap-2.5 text-foreground">
                    <Icon className="h-4 w-4 text-primary" />
                    <h3 className="font-semibold">{item.title}</h3>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-background">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <MessageSquare className="h-4 w-4" />
            <span>AutoMessage</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/login" className="hover:text-foreground transition-colors">
              Sign in
            </Link>
            <Link href="/signup" className="hover:text-foreground transition-colors">
              Create account
            </Link>
            <Link href="/dashboard" className="hover:text-foreground transition-colors">
              Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
