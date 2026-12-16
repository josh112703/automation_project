"use client";

import { useEffect, useState } from "react";
import {
  Calendar,
  Check,
  Clock3,
  MessageSquare,
  Play,
  RotateCcw,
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
  }
> = {
  booking: {
    label: "Book an appointment",
    channel: "Messenger",
    sender: "maya.chen",
    time: "09:42",
    incoming: "Hi, do you have anything open tomorrow at 10:00 AM?",
    routeLabel: "Appointment booking",
    calendarCheck: "10:00-10:30, available",
    reply: "Tomorrow at 10:00 AM is available. Would you like me to book it?",
  },
  template: {
    label: "Saved reply",
    channel: "Instagram",
    sender: "@arjun_k",
    time: "11:15",
    incoming: "hello",
    routeLabel: "Saved reply: Welcome",
    calendarCheck: "No calendar action needed",
    reply: "Hello Arjun! How can we help you today?",
  },
  hours: {
    label: "Outside business hours",
    channel: "Web",
    sender: "alex@studio.co",
    time: "19:08",
    incoming: "Can I book a consultation for 8:30 PM tonight?",
    routeLabel: "Business hours: 09:00-17:00",
    calendarCheck: "Outside business hours",
    reply: "We are closed now. I can help you book during our business hours, 9:00 AM to 5:00 PM.",
  },
};

export function LandingPreview() {
  const [active, setActive] = useState<ScenarioKey>("booking");
  const [runState, setRunState] = useState<"idle" | "running" | "complete">("idle");
  const scenario = SCENARIOS[active];

  useEffect(() => {
    if (runState !== "running") return;
    const timer = window.setTimeout(() => setRunState("complete"), 650);
    return () => window.clearTimeout(timer);
  }, [runState]);

  const selectScenario = (key: ScenarioKey) => {
    setActive(key);
    setRunState("idle");
  };

  const renderVariant = (variant: "compact" | "conversation" | "message-led") => {
    const layout = {
      compact: {
        root: "preview-compact p-3 sm:p-4",
        header: "mb-2 flex items-center justify-between pb-2",
        icon: "h-7 w-7",
        messages: "preview-messages sm:min-h-[88px]",
        incoming: "max-w-[82%] rounded-lg bg-muted/70 px-3 py-2 text-sm leading-5",
        outgoing: "max-w-[82%] rounded-lg bg-primary px-3 py-2 text-sm leading-5 text-primary-foreground",
        actionRow: "mt-2 flex justify-end border-t border-border pt-2",
        button: "h-9 w-auto border border-border bg-transparent px-3 text-xs font-medium text-foreground hover:bg-muted",
      },
      conversation: {
        root: "preview-conversation p-4 sm:p-5",
        header: "mb-3 flex items-center justify-between border-b border-border pb-3",
        icon: "h-8 w-8",
        messages: "preview-messages grid min-h-[96px] grid-cols-1 gap-3 sm:grid-cols-2",
        incoming: "max-w-full rounded-lg bg-muted/70 px-3.5 py-3 text-sm leading-6",
        outgoing: "max-w-full rounded-lg bg-primary px-3.5 py-3 text-sm leading-6 text-primary-foreground",
        actionRow: "mt-3 flex justify-end border-t border-border pt-3",
        button: "h-9 w-auto px-4 text-sm",
      },
      "message-led": {
        root: "preview-message-led p-4 sm:p-5",
        header: "mb-3 flex items-center justify-between border-b border-border pb-3",
        icon: "h-8 w-8",
        messages: "preview-messages min-h-[84px] sm:min-h-[96px]",
        incoming: "max-w-full rounded-md bg-muted/70 px-4 py-3 text-base leading-6",
        outgoing: "max-w-[90%] rounded-md bg-primary px-4 py-3 text-sm leading-6 text-primary-foreground",
        actionRow: "mt-3 flex justify-center border-t border-border pt-3",
        button: "h-10 w-full px-4 text-sm",
      },
    }[variant];

    return (
      <div className={layout.root}>
        <div className={layout.header}>
          <div className="flex items-center gap-2.5">
            <span className={`flex ${layout.icon} items-center justify-center rounded-full bg-muted text-muted-foreground`}>
              <MessageSquare className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold">{scenario.sender}</p>
              <p className="text-[11px] text-muted-foreground">{scenario.channel}</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
            <Clock3 className="h-3.5 w-3.5" />
            {scenario.time}
          </span>
        </div>

        {variant === "conversation" ? (
          <div className={layout.messages}>
            <div className="self-start">
              <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">Customer</p>
              <div className={layout.incoming}>{scenario.incoming}</div>
            </div>
            <div className="self-start">
              {runState === "idle" ? (
                <p className="mt-5 text-xs leading-5 text-muted-foreground">Run the sample to see the reply.</p>
              ) : runState === "running" ? (
                <div aria-live="polite" className="mt-5 flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-2">
                  {[0, 1, 2].map((dot) => (
                    <span key={dot} className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary motion-reduce:animate-none" style={{ animationDelay: `${dot * 120}ms` }} />
                  ))}
                </div>
              ) : (
                <>
                  <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">AutoMessage</p>
                  <div aria-live="polite" className={layout.outgoing}>{scenario.reply}</div>
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                    <span>Handled by: {scenario.routeLabel}</span>
                    <span className="inline-flex items-center gap-1">
                      {active === "template" ? <Check className="h-3 w-3" /> : <Calendar className="h-3 w-3" />}
                      {scenario.calendarCheck}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className={layout.messages}>
            {variant === "message-led" && <p className="mb-1 text-[11px] font-medium text-muted-foreground">Customer message</p>}
            <div className="mr-8">
              <div className={layout.incoming}>{scenario.incoming}</div>
            </div>
            {runState === "running" && (
              <div aria-live="polite" className="mt-3 flex justify-end">
                <div className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-2">
                  {[0, 1, 2].map((dot) => (
                    <span key={dot} className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary motion-reduce:animate-none" style={{ animationDelay: `${dot * 120}ms` }} />
                  ))}
                </div>
              </div>
            )}
            {runState === "complete" && (
              <div aria-live="polite" className="mt-3 space-y-2">
                {variant === "message-led" && <p className="text-right text-[11px] font-medium text-muted-foreground">Reply</p>}
                <div className="ml-8 flex justify-end">
                  <div className={layout.outgoing}>{scenario.reply}</div>
                </div>
                <div className="flex flex-wrap justify-end gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                  <span>Handled by: {scenario.routeLabel}</span>
                  <span className="inline-flex items-center gap-1">
                    {active === "template" ? <Check className="h-3 w-3" /> : <Calendar className="h-3 w-3" />}
                    {scenario.calendarCheck}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        <div className={layout.actionRow}>
          <button
            type="button"
            aria-pressed={runState === "running"}
            disabled={runState === "running"}
            onClick={() => setRunState(runState === "complete" ? "idle" : "running")}
            className={`inline-flex ${layout.button} items-center justify-center gap-2 rounded-md font-semibold transition-colors disabled:cursor-wait disabled:opacity-70`}
          >
            {runState === "idle" && <><Play className="h-4 w-4" /> Run sample</>}
            {runState === "running" && "Processing..."}
            {runState === "complete" && <><RotateCcw className="h-4 w-4" /> Reset sample</>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="relative w-full overflow-hidden rounded-lg bg-card text-card-foreground ring-1 ring-border">
      <div className="border-b border-border px-4 py-3 sm:px-5">
        <div className="mb-2 flex items-center justify-between">
          <div className="text-sm font-semibold text-foreground">
            Example conversation
          </div>
          <span className="text-xs text-muted-foreground">Example</span>
        </div>
        <div className="flex gap-5 overflow-x-auto border-b border-border sm:gap-7">
          {(Object.keys(SCENARIOS) as ScenarioKey[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={active === key}
              onClick={() => selectScenario(key)}
              className={`min-h-10 shrink-0 border-b-2 px-1 text-xs font-medium leading-tight transition-colors ${
                active === key
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {SCENARIOS[key].label}
            </button>
          ))}
        </div>
      </div>

      {renderVariant("compact")}
    </div>
  );
}
