import { NextRequest, NextResponse } from "next/server";
import { fetchAction } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { getConvexUrl } from "@/lib/convex-url";

// TypeScript types for request and response
interface CheckSlotRequest {
  clientName: string;
  requestedTime: string; // ISO date string
}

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

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) {
      return NextResponse.json({ error: "Bearer integration token required" }, { status: 401 });
    }
    const convexUrl = getConvexUrl();
    const body: CheckSlotRequest = await request.json();
    
    // Validate required fields
    if (!body.clientName || !body.requestedTime) {
      return NextResponse.json(
        { error: "Missing required fields: clientName and requestedTime" },
        { status: 400 }
      );
    }

    // Parse the requested time
    const requestedDate = new Date(body.requestedTime);
    if (isNaN(requestedDate.getTime())) {
      return NextResponse.json(
        { error: "Invalid requestedTime format. Must be valid ISO date string." },
        { status: 400 }
      );
    }

    // Extract date and time slot
    const dateStr = requestedDate.toISOString().split("T")[0];
    const hours = requestedDate.getHours();
    const minutes = requestedDate.getMinutes();
    const timeSlot = `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;

    // Check availability using Google Calendar integration
    let availableSlots: string[];
    try {
      availableSlots = await fetchAction(
        api.integrations.checkSlot,
        { token, date: dateStr },
        { url: convexUrl }
      );
    } catch (error) {
      if (error instanceof Error && error.message === "Invalid integration token") {
        return NextResponse.json({ error: error.message }, { status: 401 });
      }
      throw error;
    }

    // Check if the requested slot is available
    const isAvailable = availableSlots.includes(timeSlot);

    if (isAvailable) {
      // Slot is available
      const response: AvailableResponse = {
        available: true,
        message: `Great news! The slot at ${timeSlot} on ${dateStr} is available for ${body.clientName}.`,
        startTime: body.requestedTime,
      };
      return NextResponse.json(response, { status: 200 });
    } else {
      // Slot is busy, generate alternatives
      const alternatives = generateAlternativeSlots(dateStr);
      
      const response: BusyResponse = {
        available: false,
        message: `Sorry, the slot at ${timeSlot} on ${dateStr} is already booked. Here are some alternative options:`,
        alternatives,
      };
      return NextResponse.json(response, { status: 200 });
    }
  } catch (error) {
    console.error("Check slot API error:", error);
    const errorResponse: ErrorResponse = {
      error: error instanceof Error ? error.message : "Internal server error",
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}

// Generate alternative slots when requested slot is unavailable
function generateAlternativeSlots(dateStr: string): AlternativeSlot[] {
  const alternatives: AlternativeSlot[] = [];

  // Option A: Same day at 1:00 PM (13:00)
  const optionADate = new Date(`${dateStr}T13:00:00`);
  alternatives.push({
    label: "Option A",
    isoTime: optionADate.toISOString(),
    formatted: formatDateTime(optionADate),
  });

  // Option B: Next day at 2:00 PM (14:00)
  const optionBDate = new Date(dateStr);
  optionBDate.setDate(optionBDate.getDate() + 1);
  optionBDate.setHours(14, 0, 0, 0);
  alternatives.push({
    label: "Option B",
    isoTime: optionBDate.toISOString(),
    formatted: formatDateTime(optionBDate),
  });

  return alternatives;
}

// Format date time for human-readable display
function formatDateTime(date: Date): string {
  const options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  };
  return date.toLocaleDateString("en-US", options);
}
