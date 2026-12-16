import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  FileText,
  MessageSquare,
  Terminal,
} from "lucide-react";
import { LandingPreview } from "@/components/landing-preview";

const steps = [
  {
    number: "01",
    title: "Connect your accounts",
    description:
      "Connect your Facebook Page and Instagram account, then choose the Google Calendar where you manage appointments.",
  },
  {
    number: "02",
    title: "Choose how it should respond",
    description:
      "Choose when you take appointments, how long they last, and what to say when customers ask common questions.",
  },
  {
    number: "03",
    title: "Try it, then go live",
    description:
      "Try a sample conversation before connecting your inbox to customers.",
  },
];

const capabilities = [
  {
    icon: MessageSquare,
    title: "Facebook and Instagram messages",
    description:
      "See messages from your connected Facebook and Instagram accounts in one place.",
  },
  {
    icon: Calendar,
    title: "Calendar bookings",
    description:
      "Check your availability and add confirmed appointments to Google Calendar.",
  },
  {
    icon: FileText,
    title: "Ready-made replies",
    description:
      "Answer common questions with saved replies that can include a customer's name, date, or time.",
  },
  {
    icon: Terminal,
    title: "Practice before going live",
    description:
      "Try sample conversations to see how your replies and booking settings work before customers use them.",
  },
];

function MessengerMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-7" aria-hidden="true">
      <path fill="#1877F2" d="M4.4 16.8 4.8 21c.1.8 1 1.3 1.7.8l4.2-2.7z" />
      <circle cx="12" cy="10.8" r="9.3" fill="#1877F2" />
      <path transform="translate(-1.2 0)" fill="white" d="m6.2 14.4 3.4-5.1c.3-.5 1-.6 1.5-.3l3.2 2.4 4.2-3.1c.9-.7 2 .4 1.4 1.3l-3.5 5.4c-.3.5-1 .6-1.5.3l-3.1-2.3-4.2 3.1c-.9.7-2-.4-1.4-1.7Z" />
    </svg>
  );
}

function InstagramMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-7" aria-hidden="true">
      <defs>
        <linearGradient id="instagram-gradient" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#FFB900" />
          <stop offset="0.45" stopColor="#FF0169" />
          <stop offset="1" stopColor="#7638FA" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="20" height="20" rx="6" fill="url(#instagram-gradient)" />
      <rect x="6.5" y="6.5" width="11" height="11" rx="3.5" fill="none" stroke="white" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="2.7" fill="none" stroke="white" strokeWidth="1.8" />
      <circle cx="17.2" cy="6.9" r="1" fill="white" />
    </svg>
  );
}

function GoogleCalendarMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-7" aria-hidden="true">
      <defs>
        <clipPath id="calendar-mark-clip">
          <rect x="2" y="2" width="20" height="20" rx="3.2" />
        </clipPath>
      </defs>
      <g clipPath="url(#calendar-mark-clip)">
        <rect x="2" y="2" width="20" height="20" fill="#4285F4" />
        <rect x="2" y="2" width="12" height="7" fill="#4C8BF5" />
        <rect x="14" y="2" width="8" height="7" fill="#1967D2" />
        <rect x="2" y="9" width="7" height="13" fill="#188038" />
        <rect x="9" y="9" width="7" height="13" fill="#34A853" />
        <rect x="16" y="9" width="6" height="9" fill="#FBBC04" />
        <path fill="#EA4335" d="M16 18h6l-6 4z" />
        <rect x="8" y="7" width="8" height="9" fill="white" />
        <text x="12" y="14.7" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#4285F4">31</text>
      </g>
    </svg>
  );
}

export default function Home() {
  return (
    <div className="bg-background text-foreground">
      {/* Hero */}
      <section className="border-b border-border bg-background">
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <div className="hero-hierarchy grid min-h-0 grid-cols-1 items-center lg:min-h-[430px] lg:grid-cols-[0.9fr_1.1fr]">
            <div className="hero-copy flex min-w-0 flex-col justify-center lg:py-8">
                      <h1 className="hero-title max-w-[640px] font-semibold leading-[1.04] tracking-[-0.04em]">
                        Handle customer messages and bookings in one place.
                      </h1>
                      <p className="mt-4 max-w-lg text-base leading-7 text-muted-foreground">
                        Reply to Messenger and Instagram inquiries, then add confirmed appointments to Google Calendar.
                      </p>
                      <div className="mt-6 flex flex-wrap items-center gap-3">
                        <Link
                          href="/signup"
                          className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                        >
                          Create an account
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
            <div className="hero-preview flex min-w-0 flex-col justify-center">
              <LandingPreview />
            </div>
          </div>
        </div>
      </section>

      {/* Connected tools */}
      <section className="border-y border-border bg-card">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-14 lg:grid-cols-[0.9fr_1.5fr] lg:items-center lg:gap-20">
          <div>
            <p className="mb-3 text-sm font-medium text-primary">
              A little less juggling
            </p>
            <h2 className="max-w-sm text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Meet people where they already are.
            </h2>
            <p className="mt-4 max-w-md text-[15px] leading-7 text-muted-foreground sm:text-base">
              Keep the conversation natural. AutoMessage brings your inbox and calendar together, so a simple question can become a confirmed appointment.
            </p>
          </div>

          <div className="relative grid gap-3 sm:grid-cols-3 sm:items-center sm:gap-0">
            <div className="relative flex items-center gap-4 rounded-2xl bg-white/70 p-4 sm:mr-8 sm:block sm:bg-transparent sm:p-0">
              <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-[#e8f1ff] text-[#1877F2] ring-8 ring-card">
                <MessengerMark />
              </div>
              <div className="sm:mt-5">
                <p className="font-semibold text-foreground">Messenger</p>
                <p className="mt-1 text-sm leading-5 text-muted-foreground">Start the conversation</p>
              </div>
            </div>
            <div className="relative flex items-center gap-4 rounded-2xl bg-white/70 p-4 sm:mr-8 sm:block sm:bg-transparent sm:p-0">
              <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-[#fce8f0] text-[#E1306C] ring-8 ring-card">
                <InstagramMark />
              </div>
              <div className="sm:mt-5">
                <p className="font-semibold text-foreground">Instagram</p>
                <p className="mt-1 text-sm leading-5 text-muted-foreground">Keep it personal</p>
              </div>
            </div>
            <div className="relative flex items-center gap-4 rounded-2xl bg-white/70 p-4 sm:block sm:bg-transparent sm:p-0">
              <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-secondary text-primary ring-8 ring-card">
                <GoogleCalendarMark />
              </div>
              <div className="sm:mt-5">
                <p className="font-semibold text-foreground">Google Calendar</p>
                <p className="mt-1 text-sm leading-5 text-muted-foreground">Make a time that works</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
          <div className="mb-8 max-w-3xl">
            <div>
              <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
                Get set up in three steps
              </h2>
            </div>
            <p className="mt-3 max-w-xl text-base leading-7 text-muted-foreground">
              Connect the accounts you use, set your appointment hours, and try a sample conversation.
            </p>
          </div>
          <div className="grid grid-cols-1 divide-y divide-border border-y border-border md:grid-cols-3 md:divide-x md:divide-y-0">
            {steps.map((step) => (
              <div
                key={step.number}
                className="py-6 md:px-6 md:py-7"
              >
                <span className="text-sm font-medium tabular-nums text-primary">
                  {step.number}
                </span>
                <h3 className="mt-3 text-lg font-semibold text-foreground">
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
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="mb-8 max-w-xl">
            <h2 className="text-2xl font-semibold tracking-tight">
              Messages, replies, and appointments
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Read customer messages, answer common questions, and keep appointments organized in one place.
            </p>
          </div>
          <div className="grid grid-cols-1 border-y border-border md:grid-cols-2">
            {capabilities.map((item, index) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`space-y-3 border-b border-border py-6 last:border-b-0 md:px-6 md:py-7 ${
                    index % 2 === 0 ? "md:border-r md:pr-6" : "md:pl-6"
                  } ${index < 2 ? "md:border-b" : "md:border-b-0"}`}
                >
                  <div className="flex items-center gap-3 text-foreground">
                    <span className="flex h-8 w-8 items-center justify-center text-muted-foreground">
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
