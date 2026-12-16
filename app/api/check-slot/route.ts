import { NextRequest, NextResponse } from "next/server";
import { fetchAction } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { getConvexUrl } from "@/lib/convex-url";
import { isRecord } from "@/lib/utils";

interface AvailableResponse {
  available: true;
  message: string;
  startTime: string;
}

interface AlternativeSlot {
  label: string;
  isoTime: string;
  formatted: string;
}

interface BusyResponse {
  available: false;
  message: string;
  alternatives: AlternativeSlot[];
}

interface ErrorResponse {
  error: string;
}

function extractDateAndSlot(
  requestedTime: string,
  timeZone = "UTC"
): {
  dateStr: string;
  timeSlot: string;
} | null {
  const parsed = new Date(requestedTime);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  // Preserve explicit wall-clock date & time if provided without 'Z' or offset
  const wallClockMatch =
    /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/.exec(
      requestedTime.trim()
    );
  if (wallClockMatch) {
    return {
      dateStr: wallClockMatch[1],
      timeSlot: `${wallClockMatch[2]}:${wallClockMatch[3]}`,
    };
  }

  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(parsed)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value])
  );
  return {
    dateStr: `${parts.year}-${parts.month}-${parts.day}`,
    timeSlot: `${parts.hour}:${parts.minute}`,
  };
}

function addDays(dateStr: string, days: number): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
}

function formatSlot(
  dateStr: string,
  timeSlot: string,
  timeZone: string
): AlternativeSlot {
  const isoTime = `${dateStr}T${timeSlot}:00`;
  const [year, month, day] = dateStr.split("-").map(Number);
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(Date.UTC(year, month - 1, day, 12)));
  const formatted = `${formattedDate} at ${timeSlot} (${timeZone})`;

  return {
    label: "",
    isoTime,
    formatted,
  };
}

export async function POST(request: NextRequest) {
  try {
    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (contentLength > 8_192) {
      return NextResponse.json({ error: "Request body is too large" }, { status: 413 });
    }
    const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) {
      return NextResponse.json({ error: "Bearer integration token required" }, { status: 401 });
    }
    const convexUrl = getConvexUrl();

    let rawText: string;
    try {
      rawText = await request.text();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
    if (rawText.length > 8_192) {
      return NextResponse.json({ error: "Request body is too large" }, { status: 413 });
    }
    let rawBody: unknown;
    try {
      rawBody = JSON.parse(rawText);
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const clientName =
      isRecord(rawBody) && typeof rawBody.clientName === "string"
        ? rawBody.clientName.trim()
        : "";
    const requestedTime =
      isRecord(rawBody) && typeof rawBody.requestedTime === "string"
        ? rawBody.requestedTime.trim()
        : "";

    if (!clientName || !requestedTime) {
      return NextResponse.json(
        { error: "Missing required fields: clientName and requestedTime" },
        { status: 400 }
      );
    }
    if (clientName.length > 200 || requestedTime.length > 64) {
      return NextResponse.json({ error: "Client name or requested time is too long" }, { status: 400 });
    }

    const extracted = extractDateAndSlot(requestedTime);
    if (!extracted) {
      return NextResponse.json(
        { error: "Invalid requestedTime format. Must be valid ISO date string." },
        { status: 400 }
      );
    }
    if (extracted.dateStr < "2000-01-01" || extracted.dateStr > "2100-12-31") {
      return NextResponse.json({ error: "Requested date is outside the supported range" }, { status: 400 });
    }

    let { dateStr, timeSlot } = extracted;

    let availableSlots: string[];
    let timeZone: string;
    try {
      const slotResult = await fetchAction(
        api.integrations.checkSlot,
        { token, date: dateStr },
        { url: convexUrl }
      );
      availableSlots = slotResult.slots;
      timeZone = slotResult.timeZone;
    } catch (error) {
      if (error instanceof Error && error.message === "Invalid integration token") {
        return NextResponse.json({ error: error.message }, { status: 401 });
      }
      throw error;
    }

    const localized = extractDateAndSlot(requestedTime, timeZone);
    if (localized && localized.dateStr !== dateStr) {
      dateStr = localized.dateStr;
      timeSlot = localized.timeSlot;
      const retryResult = await fetchAction(
        api.integrations.checkSlot,
        { token, date: dateStr },
        { url: convexUrl }
      );
      availableSlots = retryResult.slots;
    } else if (localized) {
      timeSlot = localized.timeSlot;
    }

    if (availableSlots.includes(timeSlot)) {
      const response: AvailableResponse = {
        available: true,
        message: `Great news! The slot at ${timeSlot} on ${dateStr} is available for ${clientName}.`,
        startTime: requestedTime,
      };
      return NextResponse.json(response, { status: 200 });
    }

    const candidatePairs: Array<{ date: string; time: string }> = availableSlots
      .slice(0, 2)
      .map((time) => ({ date: dateStr, time }));

    if (candidatePairs.length < 2) {
      const nextDate = addDays(dateStr, 1);
      const { slots: nextDaySlots } = await fetchAction(
        api.integrations.checkSlot,
        { token, date: nextDate },
        { url: convexUrl }
      );
      for (const time of nextDaySlots) {
        if (candidatePairs.length >= 2) break;
        candidatePairs.push({ date: nextDate, time });
      }
    }

    const alternatives: AlternativeSlot[] = candidatePairs.map((slot, index) => ({
      ...formatSlot(slot.date, slot.time, timeZone),
      label: index === 0 ? "Option A" : "Option B",
    }));

    const response: BusyResponse = {
      available: false,
      message: alternatives.length
        ? `Sorry, the slot at ${timeSlot} on ${dateStr} is unavailable. Here are some alternative options:`
        : `Sorry, the slot at ${timeSlot} on ${dateStr} is unavailable and no nearby open slots were found.`,
      alternatives,
    };
    return NextResponse.json(response, { status: 200 });
  } catch (error) {
    console.error("Check slot API error:", error);
    const errorResponse: ErrorResponse = { error: "Unable to check availability" };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}
