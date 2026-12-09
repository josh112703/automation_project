"use node";

import { createDecipheriv } from "node:crypto";
import { google } from "googleapis";
import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { action, env, internalAction, type ActionCtx } from "./_generated/server";
import { requireUserId } from "./lib/auth";

function decryptGoogleRefreshToken(connection: Doc<"googleCalendarConnections">) {
  const encryptionKey = env.GOOGLE_TOKEN_ENCRYPTION_KEY;
  const key = encryptionKey ? Buffer.from(encryptionKey, "base64") : Buffer.alloc(0);
  if (key.length !== 32) {
    throw new Error("Google Calendar token encryption key is not configured");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(connection.refreshTokenIv, "base64url")
  );
  decipher.setAuthTag(Buffer.from(connection.refreshTokenAuthTag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(connection.encryptedRefreshToken, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

async function getCalendarContext(ctx: ActionCtx, ownerId: Doc<"users">["_id"]) {
  const [connection, settings] = await Promise.all([
    ctx.runQuery(internal.googleCalendarAuth.getForOwner, { ownerId }),
    ctx.runQuery(internal.settings.getForOwner, { ownerId }),
  ]);
  if (connection) {
    const clientId = env.GOOGLE_OAUTH_CLIENT_ID;
    const clientSecret = env.GOOGLE_OAUTH_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      throw new Error("Google Calendar OAuth credentials are not configured");
    }

    const auth = new google.auth.OAuth2(clientId, clientSecret);
    auth.setCredentials({ refresh_token: decryptGoogleRefreshToken(connection) });
    return {
      calendar: google.calendar({ version: "v3", auth }),
      calendarId: connection.calendarId,
    };
  }

  if (!settings?.googleServiceAccountEmail || !settings.googlePrivateKey) {
    throw new Error("Google Calendar is not connected");
  }
  const auth = new google.auth.JWT({
    email: settings.googleServiceAccountEmail,
    key: settings.googlePrivateKey.replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/calendar"],
  });
  await auth.authorize();
  if (!settings.googleCalendarId) {
    throw new Error("Google Calendar is not configured");
  }
  return {
    calendar: google.calendar({ version: "v3", auth }),
    calendarId: settings.googleCalendarId,
  };
}

export const disconnect = action({
  args: {},
  handler: async (ctx) => {
    const ownerId = await requireUserId(ctx);
    const connection = await ctx.runQuery(
      internal.googleCalendarAuth.getForOwner,
      { ownerId }
    );
    if (!connection) {
      return null;
    }

    const clientId = env.GOOGLE_OAUTH_CLIENT_ID;
    const clientSecret = env.GOOGLE_OAUTH_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      throw new Error("Google Calendar OAuth credentials are not configured");
    }
    const oauth = new google.auth.OAuth2(clientId, clientSecret);
    await oauth.revokeToken(decryptGoogleRefreshToken(connection));
    await ctx.runMutation(internal.googleCalendarAuth.deleteForOwner, {
      ownerId,
    });
    return null;
  },
});

export const checkAvailability = internalAction({
  args: {
    ownerId: v.id("users"),
    date: v.string(),
  },
  handler: async (ctx, args): Promise<Array<{ start: string; end: string }>> => {
    const { calendar, calendarId } = await getCalendarContext(ctx, args.ownerId);
    const startOfDay = new Date(`${args.date}T00:00:00.000Z`);
    const endOfDay = new Date(`${args.date}T23:59:59.999Z`);
    const response = await calendar.freebusy.query({
      requestBody: {
        timeMin: startOfDay.toISOString(),
        timeMax: endOfDay.toISOString(),
        items: [{ id: calendarId }],
      },
    });
    const busy = response.data.calendars?.[calendarId]?.busy ?? [];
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
    const { calendar, calendarId } = await getCalendarContext(ctx, args.ownerId);
    const event = await calendar.events.insert({
      calendarId,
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
    const { calendar, calendarId } = await getCalendarContext(ctx, args.ownerId);
    const event = await calendar.events.update({
      calendarId,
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
    const { calendar, calendarId } = await getCalendarContext(ctx, args.ownerId);
    await calendar.events.delete({
      calendarId,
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
    const connection = await ctx.runQuery(
      internal.googleCalendarAuth.getForOwner,
      { ownerId: args.ownerId }
    );
    if (!connection && !settings?.googleCalendarId) {
      return localSlots;
    }

    const busySlots: Array<{ start: string; end: string }> = await ctx.runAction(
      internal.googleCalendar.checkAvailability,
      args
    );
    const durationMs = (settings?.slotDurationMinutes ?? 30) * 60_000;
    return localSlots.filter((timeSlot) => {
      const start = new Date(`${args.date}T${timeSlot}:00`);
      const end = new Date(start.getTime() + durationMs);
      return !busySlots.some(
        (busy) => start < new Date(busy.end) && end > new Date(busy.start)
      );
    });
  },
});
