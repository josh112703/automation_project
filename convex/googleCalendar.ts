"use node";

import { google } from "googleapis";
import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";

async function getCalendarClient(settings: Doc<"settings">) {
  if (!settings.googleServiceAccountEmail || !settings.googlePrivateKey) {
    throw new Error("Google Calendar credentials are not configured");
  }

  const auth = new google.auth.JWT({
    email: settings.googleServiceAccountEmail,
    key: settings.googlePrivateKey.replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/calendar"],
  });
  await auth.authorize();
  return google.calendar({ version: "v3", auth });
}

export const checkAvailability = internalAction({
  args: {
    ownerId: v.id("users"),
    date: v.string(),
  },
  handler: async (ctx, args): Promise<Array<{ start: string; end: string }>> => {
    const settings = await ctx.runQuery(internal.settings.getForOwner, {
      ownerId: args.ownerId,
    });
    if (!settings?.googleCalendarId) {
      throw new Error("Google Calendar is not configured");
    }

    const calendar = await getCalendarClient(settings);
    const startOfDay = new Date(`${args.date}T00:00:00.000Z`);
    const endOfDay = new Date(`${args.date}T23:59:59.999Z`);
    const response = await calendar.freebusy.query({
      requestBody: {
        timeMin: startOfDay.toISOString(),
        timeMax: endOfDay.toISOString(),
        items: [{ id: settings.googleCalendarId }],
      },
    });
    const busy = response.data.calendars?.[settings.googleCalendarId]?.busy ?? [];
    return busy.flatMap((slot) =>
      slot.start && slot.end ? [{ start: slot.start, end: slot.end }] : []
    );
  },
});

export const createEvent = internalAction({
  args: {
    ownerId: v.id("users"),
    title: v.string(),
    description: v.string(),
    start: v.string(),
    end: v.string(),
    attendees: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args): Promise<string> => {
    const settings = await ctx.runQuery(internal.settings.getForOwner, {
      ownerId: args.ownerId,
    });
    if (!settings?.googleCalendarId) {
      throw new Error("Google Calendar is not configured");
    }

    const calendar = await getCalendarClient(settings);
    const event = await calendar.events.insert({
      calendarId: settings.googleCalendarId,
      requestBody: {
        summary: args.title,
        description: args.description,
        start: { dateTime: args.start },
        end: { dateTime: args.end },
        attendees: args.attendees?.map((email) => ({ email })),
      },
    });
    if (!event.data.id) {
      throw new Error("Google Calendar did not return an event ID");
    }
    return event.data.id;
  },
});

export const updateEvent = internalAction({
  args: {
    ownerId: v.id("users"),
    eventId: v.string(),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    start: v.optional(v.string()),
    end: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<{ id: string | null; summary: string | null }> => {
    const settings = await ctx.runQuery(internal.settings.getForOwner, {
      ownerId: args.ownerId,
    });
    if (!settings?.googleCalendarId) {
      throw new Error("Google Calendar is not configured");
    }
    const calendar = await getCalendarClient(settings);
    const event = await calendar.events.update({
      calendarId: settings.googleCalendarId,
      eventId: args.eventId,
      requestBody: {
        ...(args.title !== undefined && { summary: args.title }),
        ...(args.description !== undefined && { description: args.description }),
        ...(args.start !== undefined && { start: { dateTime: args.start } }),
        ...(args.end !== undefined && { end: { dateTime: args.end } }),
      },
    });
    return {
      id: event.data.id ?? null,
      summary: event.data.summary ?? null,
    };
  },
});

export const deleteEvent = internalAction({
  args: {
    ownerId: v.id("users"),
    eventId: v.string(),
  },
  handler: async (ctx, args) => {
    const settings = await ctx.runQuery(internal.settings.getForOwner, {
      ownerId: args.ownerId,
    });
    if (!settings?.googleCalendarId) {
      throw new Error("Google Calendar is not configured");
    }
    const calendar = await getCalendarClient(settings);
    await calendar.events.delete({
      calendarId: settings.googleCalendarId,
      eventId: args.eventId,
    });
    return { success: true };
  },
});

export const getAvailableSlots = internalAction({
  args: {
    ownerId: v.id("users"),
    date: v.string(),
  },
  handler: async (ctx, args): Promise<string[]> => {
    const localSlots: string[] = await ctx.runQuery(
      internal.scheduler.getAvailableSlotsForOwner,
      args
    );
    const settings = await ctx.runQuery(internal.settings.getForOwner, {
      ownerId: args.ownerId,
    });
    if (!settings?.googleCalendarId) {
      return localSlots;
    }

    const busySlots: Array<{ start: string; end: string }> = await ctx.runAction(
      internal.googleCalendar.checkAvailability,
      args
    );
    const durationMs = settings.slotDurationMinutes * 60_000;
    return localSlots.filter((timeSlot) => {
      const start = new Date(`${args.date}T${timeSlot}:00`);
      const end = new Date(start.getTime() + durationMs);
      return !busySlots.some(
        (busy) => start < new Date(busy.end) && end > new Date(busy.start)
      );
    });
  },
});
