"use client";

import { useState } from "react";
import {
  Calendar,
  Check,
  MessageSquare,
  Play,
  RotateCcw,
  Sparkles,
} from "lucide-react";

type ScenarioKey = "booking" | "template" | "hours";

const SCENARIOS: Record<
  ScenarioKey,
  {
    label: string;
    channel: string;
    sender: string;
    time: string;
    incoming: string;
    routeLabel: string;
    calendarCheck: string;
    reply: string;
    status: string;
  }
> = {
  booking: {
    label: "Slot booking",
    channel: "Messenger",
    sender: "maya.chen",
    time: "09:42",
    incoming: "Hi, do you have anything open tomorrow at 10:00 AM?",
    routeLabel: "AI + Google Calendar",
    calendarCheck: "10:00–10:30 · Available",
    reply: "Tomorrow at 10:00 AM is open. I've booked your 30-minute slot and added it to the calendar.",
    status: "Scheduled",
  },
  template: {
    label: "Template match",
    channel: "Instagram",
    sender: "@arjun_k",
    time: "11:15",
    incoming: "hello",
    routeLabel: "Template: Welcome",
    calendarCheck: "No calendar action needed",
    reply: "Hello Arjun! How can we help you today?",
    status: "Replied",
  },
  hours: {
    label: "Outside hours",
    channel: "Web",
    sender: "alex@studio.co",
    time: "19:08",
    incoming: "Can I book a consultation for 8:30 PM tonight?",
    routeLabel: "AI + Operating Hours (09:00–17:00)",
    calendarCheck: "20:30 · Outside operating hours",
    reply: "Our hours are 09:00–17:00. The next open 30-minute slot is tomorrow at 09:00 AM—would you like me to reserve it?",
    status: "Replied",
  },
};

export function LandingPreview() {
  const [active, setActive] = useState<ScenarioKey>("booking");
  const [hasRun, setHasRun] = useState(false);
  const scenario = SCENARIOS[active];

  return (
    <div className="rounded-xl border border-border/80 bg-card text-card-foreground shadow-[0_12px_32px_-16px_rgba(0,0,0,0.28)] overflow-hidden ring-1 ring-black/[0.02]">
      <div className="flex flex-col gap-2 border-b border-border bg-muted/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
          <span className="h-2 w-2 rounded-full bg-foreground" />
          <span>interactive-demo</span>
        </div>
        <div className="grid grid-cols-3 gap-1 sm:flex">
          {(Object.keys(SCENARIOS) as ScenarioKey[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={active === key}
              onClick={() => {
                setActive(key);
                setHasRun(false);
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                active === key
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              }`}
            >
              {SCENARIOS[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5 space-y-4">
        {/* Incoming message */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
              <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />
              {scenario.sender}
            </span>
            <span className="font-mono">
              {scenario.channel} · {scenario.time}
            </span>
          </div>
          <div className="rounded-lg border border-border bg-muted/30 px-3.5 py-2.5 text-sm">
            {scenario.incoming}
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            Sample only. No message is sent and no calendar event is created.
          </p>
          <button
            type="button"
            aria-pressed={hasRun}
            onClick={() => setHasRun((current) => !current)}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {hasRun ? (
              <>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset demo
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                Run sample
              </>
            )}
          </button>
        </div>

        {hasRun && (
          <div aria-live="polite" className="space-y-4">
            <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
              <div className="rounded-md border border-border bg-background px-3 py-2 shadow-xs">
                <div className="mb-0.5 flex items-center gap-1.5 text-muted-foreground">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Handler</span>
                </div>
                <div className="font-medium text-foreground">{scenario.routeLabel}</div>
              </div>
              <div className="rounded-md border border-border bg-background px-3 py-2 shadow-xs">
                <div className="mb-0.5 flex items-center gap-1.5 text-muted-foreground">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Calendar check · sample</span>
                </div>
                <div className="font-mono text-foreground">{scenario.calendarCheck}</div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Sample reply</span>
                <span className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary px-2 py-0.5 font-medium text-secondary-foreground">
                  <Check className="h-3 w-3" />
                  {scenario.status}
                </span>
              </div>
              <div className="rounded-lg bg-primary px-3.5 py-2.5 text-sm text-primary-foreground">
                {scenario.reply}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
