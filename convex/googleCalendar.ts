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

function addCalendarDays(date: string, days: number) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
}

function localCalendarTimeToUtc(date: string, time: string, timeZone: string) {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const requestedAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  let candidate = requestedAsUtc;

  for (let attempt = 0; attempt < 4; attempt++) {
    const parts = formatter.formatToParts(new Date(candidate));
    const values = Object.fromEntries(
      parts
        .filter((part) => part.type !== "literal")
        .map((part) => [part.type, Number(part.value)])
    );
    const representedAsUtc = Date.UTC(
      values.year,
      values.month - 1,
      values.day,
      values.hour,
      values.minute,
      values.second
    );
    const adjustment = requestedAsUtc - representedAsUtc;
    if (adjustment === 0) {
      return new Date(candidate);
    }
    candidate += adjustment;
  }

  throw new Error(`The requested local time does not exist in ${timeZone}`);
}

async function getCalendarContext(ctx: ActionCtx, ownerId: Doc<"users">["_id"]) {
  const [connection, settings] = await Promise.all([
    ctx.runQuery(internal.googleCalendarAuth.getForOwner, { ownerId }),
    ctx.runQuery(internal.settings.getForOwner, { ownerId }),
  ]);
  if (connection) {
    if (!connection.timeZone) {
      throw new Error(
        "Calendar time zone is missing. Disconnect and reconnect Google Calendar."
      );
    }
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
      timeZone: connection.timeZone,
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
    timeZone: "UTC",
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
    if (clientId && clientSecret) {
      try {
        const oauth = new google.auth.OAuth2(clientId, clientSecret);
        await oauth.revokeToken(decryptGoogleRefreshToken(connection));
      } catch (error) {
        console.error(
          "Google Calendar token revocation failed; removing the local connection:",
          error
        );
      }
    }
    await ctx.runMutation(internal.googleCalendarAuth.deleteForOwner, {
      ownerId,
    });
    return null;
  },
});

export const cancelAppointment = action({
  args: { appointmentId: v.id("appointments") },
  handler: async (ctx, args) => {
    const ownerId = await requireUserId(ctx);
    const appointment = await ctx.runQuery(
      internal.scheduler.getForOwner,
      { ownerId, appointmentId: args.appointmentId }
    );
    if (!appointment || appointment.status !== "scheduled") {
      throw new Error("Scheduled appointment not found");
    }

    if (appointment.googleCalendarEventId) {
      await ctx.runAction(internal.googleCalendar.deleteEvent, {
        ownerId,
        eventId: appointment.googleCalendarEventId,
      });
    }
    await ctx.runMutation(internal.scheduler.cancelForOwner, {
      ownerId,
      appointmentId: appointment._id,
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
    const { calendar, calendarId, timeZone } = await getCalendarContext(
      ctx,
      args.ownerId
    );
    const startOfDay = localCalendarTimeToUtc(args.date, "00:00", timeZone);
    const endOfDay = localCalendarTimeToUtc(
      addCalendarDays(args.date, 1),
      "00:00",
      timeZone
    );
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
    date: v.string(),
    time: v.string(),
    durationMinutes: v.number(),
  },
  handler: async (ctx, args): Promise<string> => {
    const { calendar, calendarId, timeZone } = await getCalendarContext(
      ctx,
      args.ownerId
    );
    const start = localCalendarTimeToUtc(args.date, args.time, timeZone);
    const end = new Date(start.getTime() + args.durationMinutes * 60_000);
    const busyResponse = await calendar.freebusy.query({
      requestBody: {
        timeMin: start.toISOString(),
        timeMax: end.toISOString(),
        items: [{ id: calendarId }],
      },
    });
    const busySlots = busyResponse.data.calendars?.[calendarId]?.busy ?? [];
    const hasConflict = busySlots.some(
      (slot) =>
        slot.start &&
        slot.end &&
        start < new Date(slot.end) &&
        end > new Date(slot.start)
    );
    if (hasConflict) {
      throw new Error("The requested time is no longer available");
    }
    const event = await calendar.events.insert({
      calendarId,
      requestBody: {
        summary: args.title,
        description: args.description,
        start: { dateTime: start.toISOString() },
        end: { dateTime: end.toISOString() },
      },
    });
    if (!event.data.id) {
      throw new Error("Google Calendar did not return an event ID");
    }
    return event.data.id;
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

    const timeZone = connection?.timeZone ?? "UTC";
    const busySlots: Array<{ start: string; end: string }> = await ctx.runAction(
      internal.googleCalendar.checkAvailability,
      args
    );
    const durationMs = (settings?.slotDurationMinutes ?? 30) * 60_000;
    return localSlots.filter((timeSlot) => {
      const start = localCalendarTimeToUtc(args.date, timeSlot, timeZone);
      const end = new Date(start.getTime() + durationMs);
      return !busySlots.some(
        (busy) => start < new Date(busy.end) && end > new Date(busy.start)
      );
    });
  },
});
