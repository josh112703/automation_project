import Link from "next/link";
import { ArrowRight, Calendar, FileText, MessageSquare, Terminal } from "lucide-react";
import { LandingPreview } from "@/components/landing-preview";

const steps = [
  {
    number: "01",
    title: "Connect your accounts",
    description:
      "Link your Facebook and Instagram accounts, then connect the Google Calendar you use for appointments.",
  },
  {
    number: "02",
    title: "Choose how it should respond",
    description:
      "Set your business hours, appointment length, and ready-made replies. You can also add instructions for AI replies.",
  },
  {
    number: "03",
    title: "Try it, then go live",
    description:
      "Try a sample conversation to see how it works. When you’re ready, customer messages can book appointments on your calendar.",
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
    <div className="bg-transparent text-foreground">
      {/* Hero */}
      <section className="border-b border-border bg-background">
        <div className="relative mx-auto max-w-[1680px] px-4 sm:px-6 lg:px-8">
          <div className="grid min-h-0 grid-cols-1 items-center gap-10 py-10 sm:py-14 lg:min-h-[540px] lg:grid-cols-[0.9fr_1.1fr] lg:gap-12 lg:py-16 xl:gap-16">
            <div className="flex min-w-0 flex-col justify-center lg:py-8">
              <p className="mb-5 text-sm font-medium text-muted-foreground">
                Messaging and appointment booking
              </p>
              <h1 className="max-w-[680px] text-[clamp(2.25rem,7vw,2.9rem)] font-bold leading-[1.04] tracking-[-0.035em] sm:text-[3.5rem] lg:text-[3.75rem] xl:text-[4.5rem]">
                Turn every
                <span className="text-primary"> chat</span> into a booking.
              </h1>
              <p className="mt-5 max-w-lg text-base leading-7 text-muted-foreground sm:text-lg">
                Reply to Facebook and Instagram messages and book appointments in Google Calendar.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/signup"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Start for free
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-11 items-center justify-center rounded-md border border-border bg-transparent px-5 text-sm font-medium transition-colors hover:bg-muted"
                >
                  Sign in
                </Link>
              </div>
            </div>

            <div className="flex min-w-0 flex-col justify-center">
              <div className="relative z-10 w-full">
                <LandingPreview />
              </div>
              <div className="relative z-10 mt-3 hidden w-fit max-w-full items-center gap-3 border-t border-border pt-3 xl:flex">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                  <Calendar className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs text-muted-foreground">Next slot</p>
                  <p className="text-sm font-bold">Tomorrow · 10:00 AM</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Channel strip */}
      <section className="border-b border-border bg-muted/50">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-8 gap-y-3 px-4 py-5 text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground sm:justify-between sm:px-6">
          <span>One calm place for</span>
          <span className="text-foreground">Messenger</span>
          <span className="text-foreground">Instagram</span>
          <span className="text-foreground">Google Calendar</span>
          <span className="text-foreground">AI replies</span>
        </div>
      </section>

      {/* Workflow */}
      <section className="border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="mb-12 grid gap-5 sm:grid-cols-[1fr_0.75fr] sm:items-end">
            <div>
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-primary">The flow</p>
              <h2 className="max-w-xl text-3xl font-black tracking-[-0.03em] sm:text-5xl">
                Set it up once. Let it handle bookings.
              </h2>
            </div>
            <p className="text-sm leading-7 text-muted-foreground sm:justify-self-end sm:max-w-sm">
              Connect your accounts, choose how replies and bookings should work, then try a sample conversation.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {steps.map((step, index) => (
              <div
                key={step.number}
                className="border-t-2 border-primary/35 bg-card p-6 sm:p-7"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center bg-muted font-mono text-sm font-semibold text-primary">
                  {step.number}
                </span>
                <h3 className="mt-7 text-lg font-bold text-foreground">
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {capabilities.map((item, index) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="space-y-3 border border-border bg-card p-6 sm:p-8"
                >
                  <div className="flex items-center gap-3 text-foreground">
                    <span className="flex h-9 w-9 items-center justify-center bg-muted text-primary">
                      <Icon className="h-4 w-4" />
                    </span>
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
      <footer className="bg-transparent">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <MessageSquare className="h-4 w-4" />
            <span>AutoMessage</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 sm:justify-end">
            <Link href="/faq" className="hover:text-foreground transition-colors">
              FAQ
            </Link>
            <Link href="/contact" className="hover:text-foreground transition-colors">
              Contact
            </Link>
            <Link href="/privacy-policy" className="hover:text-foreground transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms-of-service" className="hover:text-foreground transition-colors">
              Terms of Service
            </Link>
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
