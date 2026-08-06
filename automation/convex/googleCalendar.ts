"use node";

import { action } from "./_generated/server";
import { v } from "convex/values";
import { api } from "./_generated/api";
import { google } from "googleapis";
import { JWT } from "google-auth-library";
import { GoogleAuth } from "google-auth-library";

// Helper function to get authenticated Google Calendar client
async function getCalendarClient(settings: any) {
  if (!settings.googleServiceAccountEmail || !settings.googlePrivateKey) {
    throw new Error("Google Calendar credentials not configured");
  }

  const auth = new JWT({
    email: settings.googleServiceAccountEmail,
    key: settings.googlePrivateKey.replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/calendar"],
  });

  await auth.authorize();
  
  const calendar = google.calendar({ version: "v3", auth: auth as any });
  return calendar;
}

// Check availability for a specific date
export const checkAvailability = action({
  args: {
    date: v.string(),
  },
  handler: async (ctx, args): Promise<{ busy: Array<{ start: string; end: string }> }> => {
    const settings = await ctx.runQuery(api.settings.get);
    if (!settings || !settings.googleCalendarId) {
      throw new Error("Google Calendar not configured");
    }

    try {
      const calendar = await getCalendarClient(settings);
      
      // Get the start and end of the day
      const startOfDay = new Date(args.date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(args.date);
      endOfDay.setHours(23, 59, 59, 999);

      const response = await calendar.freebusy.query({
        requestBody: {
          timeMin: startOfDay.toISOString(),
          timeMax: endOfDay.toISOString(),
          items: [{ id: settings.googleCalendarId }],
        },
      });

      const busySlots = response.data.calendars?.[settings.googleCalendarId]?.busy || [];
      
      return {
        busy: busySlots.map((slot: any) => ({
          start: slot.start,
          end: slot.end,
        })),
      };
    } catch (error) {
      console.error("Google Calendar availability check error:", error);
      throw new Error(`Failed to check Google Calendar availability: ${error}`);
    }
  },
});

// Create an event in Google Calendar
export const createEvent = action({
  args: {
    title: v.string(),
    description: v.string(),
    start: v.string(),
    end: v.string(),
    attendees: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args): Promise<string> => {
    const settings = await ctx.runQuery(api.settings.get);
    if (!settings || !settings.googleCalendarId) {
      throw new Error("Google Calendar not configured");
    }

    try {
      const calendar = await getCalendarClient(settings);
      
      const event = await calendar.events.insert({
        calendarId: settings.googleCalendarId,
        requestBody: {
          summary: args.title,
          description: args.description,
          start: {
            dateTime: args.start,
          },
          end: {
            dateTime: args.end,
          },
          attendees: args.attendees?.map((email) => ({ email })),
        },
      });

      if (!event.data.id) {
        throw new Error("Failed to create Google Calendar event: No event ID returned");
      }

      return event.data.id;
    } catch (error) {
      console.error("Google Calendar event creation error:", error);
      throw new Error(`Failed to create Google Calendar event: ${error}`);
    }
  },
});

// Update an existing event
export const updateEvent = action({
  args: {
    eventId: v.string(),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    start: v.optional(v.string()),
    end: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<any> => {
    const settings = await ctx.runQuery(api.settings.get);
    if (!settings || !settings.googleCalendarId) {
      throw new Error("Google Calendar not configured");
    }

    try {
      const calendar = await getCalendarClient(settings);
      
      const event = await calendar.events.update({
        calendarId: settings.googleCalendarId,
        eventId: args.eventId,
        requestBody: {
          ...(args.title && { summary: args.title }),
          ...(args.description && { description: args.description }),
          ...(args.start && { start: { dateTime: args.start } }),
          ...(args.end && { end: { dateTime: args.end } }),
        },
      });

      return event.data;
    } catch (error) {
      console.error("Google Calendar event update error:", error);
      throw new Error(`Failed to update Google Calendar event: ${error}`);
    }
  },
});

// Delete an event
export const deleteEvent = action({
  args: {
    eventId: v.string(),
  },
  handler: async (ctx, args): Promise<{ success: boolean }> => {
    const settings = await ctx.runQuery(api.settings.get);
    if (!settings || !settings.googleCalendarId) {
      throw new Error("Google Calendar not configured");
    }

    try {
      const calendar = await getCalendarClient(settings);
      
      await calendar.events.delete({
        calendarId: settings.googleCalendarId,
        eventId: args.eventId,
      });

      return { success: true };
    } catch (error) {
      console.error("Google Calendar event deletion error:", error);
      throw new Error(`Failed to delete Google Calendar event: ${error}`);
    }
  },
});

// Get available slots for a specific date
export const getAvailableSlots = action({
  args: {
    date: v.string(),
  },
  handler: async (ctx, args): Promise<string[]> => {
    const settings = await ctx.runQuery(api.settings.get);
    if (!settings) {
      return [];
    }

    // Get operating hours from settings
    const [startHour, endHour] = settings.operatingHours.split("-").map((h: string) => parseInt(h.split(":")[0]));
    const slotDuration = settings.slotDurationMinutes;

    // Check Google Calendar availability if configured
    let busySlots: any[] = [];
    if (settings.googleCalendarId) {
      try {
        const availability = await ctx.runAction(api.googleCalendar.checkAvailability, { date: args.date });
        busySlots = availability.busy || [];
      } catch (error) {
        console.error("Failed to check Google Calendar availability, using local only:", error);
      }
    }

    // Get local appointments
    const localAppointments = await ctx.runQuery(api.scheduler.list);
    const localBookedSlots = localAppointments
      .filter((a: any) => a.date === args.date && a.status === "scheduled")
      .map((a: any) => a.timeSlot);

    // Generate available slots
    const availableSlots: string[] = [];
    for (let hour = startHour; hour < endHour; hour++) {
      for (let min = 0; min < 60; min += slotDuration) {
        const timeSlot = `${hour.toString().padStart(2, "0")}:${min.toString().padStart(2, "0")}`;
        
        // Check if slot is booked locally
        if (localBookedSlots.includes(timeSlot)) {
          continue;
        }

        // Check if slot conflicts with Google Calendar
        const slotStart = new Date(`${args.date}T${timeSlot}`);
        const slotEnd = new Date(slotStart.getTime() + slotDuration * 60000);
        
        const conflictsWithGoogle = busySlots.some((busy: any) => {
          const busyStart = new Date(busy.start);
          const busyEnd = new Date(busy.end);
          return slotStart < busyEnd && slotEnd > busyStart;
        });

        if (!conflictsWithGoogle) {
          availableSlots.push(timeSlot);
        }
      }
    }

    return availableSlots;
  },
});
