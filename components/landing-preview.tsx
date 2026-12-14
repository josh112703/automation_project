"use client";

import { useEffect, useState } from "react";
import {
  Calendar,
  Check,
  Clock3,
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
    <div className="relative w-full overflow-hidden rounded-[1.25rem] border border-border bg-card text-card-foreground shadow-[0_24px_60px_-30px_rgba(32,27,46,0.38)]">
      <div className="border-b border-border bg-[#f2efff] px-4 py-2.5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </span>
            Live sample
          </div>
          <span className="rounded-full border border-border bg-card px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            No real data
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-white/70 p-1">
          {(Object.keys(SCENARIOS) as ScenarioKey[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={active === key}
              onClick={() => selectScenario(key)}
              className={`min-h-9 rounded-lg px-2 text-[11px] font-bold leading-tight transition-all sm:text-xs ${
                active === key
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent/70 hover:text-accent-foreground"
              }`}
            >
              {SCENARIOS[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 sm:p-4">
        <div className="mb-3 flex items-center justify-between border-b border-border pb-2.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
              <MessageSquare className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-bold">{scenario.sender}</p>
              <p className="text-[11px] text-muted-foreground">{scenario.channel}</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Clock3 className="h-3.5 w-3.5" />
            {scenario.time}
          </span>
        </div>

        <div className="min-h-[180px] sm:min-h-[190px]">
          <div className="mr-10 rounded-2xl rounded-tl-md border border-border bg-muted/45 px-3.5 py-3 text-sm leading-6">
            {scenario.incoming}
          </div>

          {runState === "running" && (
            <div aria-live="polite" className="mt-3 flex justify-end">
              <div className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-2">
                {[0, 1, 2].map((dot) => (
                  <span
                    key={dot}
                    className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary"
                    style={{ animationDelay: `${dot * 120}ms` }}
                  />
                ))}
              </div>
            </div>
          )}

          {runState === "complete" && (
            <div aria-live="polite" className="mt-3 space-y-2">
              <div className="ml-10 flex justify-end">
                <div className="max-w-[88%] rounded-2xl rounded-tr-md bg-primary px-3.5 py-3 text-sm leading-6 text-primary-foreground">
                  {scenario.reply}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-1.5">
                <span className="inline-flex max-w-full items-start gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[10px] font-bold text-muted-foreground [overflow-wrap:anywhere]">
                  <Sparkles className="h-3 w-3 text-primary" />
                  {scenario.routeLabel}
                </span>
                <span className="inline-flex max-w-full items-start gap-1 rounded-full border border-border bg-secondary px-2.5 py-1 text-[10px] font-bold text-secondary-foreground [overflow-wrap:anywhere]">
                  {active === "template" ? <Check className="h-3 w-3" /> : <Calendar className="h-3 w-3" />}
                  {scenario.calendarCheck}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="mt-2 flex items-center gap-3 border-t border-border pt-2.5">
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
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:cursor-wait disabled:opacity-70"
          >
            {runState === "idle" && <><Play className="h-4 w-4" /> Run sample</>}
            {runState === "running" && "Processing…"}
            {runState === "complete" && <><RotateCcw className="h-4 w-4" /> Reset sample</>}
          </button>
        </div>
      </div>
    </div>
  );
}
