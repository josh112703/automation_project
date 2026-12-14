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

      <div className="p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between pb-2.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <MessageSquare className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold">{scenario.sender}</p>
              <p className="text-[11px] text-muted-foreground">{scenario.channel}</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Clock3 className="h-3.5 w-3.5" />
            {scenario.time}
          </span>
        </div>

        <div className="min-h-[100px] sm:min-h-[132px]">
          <div className="mr-10 max-w-[34rem] rounded-lg bg-muted/70 px-3.5 py-3 text-sm leading-6">
            {scenario.incoming}
          </div>

          {runState === "running" && (
            <div aria-live="polite" className="mt-3 flex justify-end">
              <div className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-2">
                {[0, 1, 2].map((dot) => (
                  <span
                    key={dot}
                    className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary motion-reduce:animate-none"
                    style={{ animationDelay: `${dot * 120}ms` }}
                  />
                ))}
              </div>
            </div>
          )}

          {runState === "complete" && (
            <div aria-live="polite" className="mt-3 space-y-2">
              <div className="ml-10 flex justify-end">
                <div className="max-w-[88%] rounded-lg bg-primary px-3.5 py-3 text-sm leading-6 text-primary-foreground">
                  {scenario.reply}
                </div>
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

        <div className="mt-2 flex items-center gap-3 border-t border-border pt-3">
          <button
            type="button"
            aria-pressed={runState === "running"}
            disabled={runState === "running"}
            onClick={() => {
              if (runState === "complete") {
                setRunState("idle");
              } else {
                setRunState("running");
              }
            }}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-wait disabled:opacity-70"
          >
            {runState === "idle" && <><Play className="h-4 w-4" /> Run sample</>}
            {runState === "running" && "Processing..."}
            {runState === "complete" && <><RotateCcw className="h-4 w-4" /> Reset sample</>}
          </button>
        </div>
      </div>
    </div>
  );
}
