import { v } from "convex/values";
import {
  internalQuery,
  internalMutation,
  mutation,
  query,
} from "./_generated/server";
import { requireUserId } from "./lib/auth";

const connectAttemptLifetimeMs = 10 * 60 * 1000;
const encryptedRefreshTokenValidator = v.object({
  encryptedRefreshToken: v.string(),
  refreshTokenIv: v.string(),
  refreshTokenAuthTag: v.string(),
});

export const beginConnection = mutation({
  args: { state: v.string() },
  handler: async (ctx, args) => {
    const ownerId = await requireUserId(ctx);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(args.state)) {
      throw new Error("Invalid Google Calendar connection state");
    }

    const now = Date.now();
    const attempts = await ctx.db
      .query("googleCalendarConnectAttempts")
      .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
      .take(20);
    let activeAttempts = 0;
    for (const attempt of attempts) {
      if (attempt.expiresAt <= now) {
        await ctx.db.delete(attempt._id);
      } else {
        activeAttempts++;
      }
    }
    if (activeAttempts >= 5) {
      throw new Error("Too many pending Google Calendar connection attempts");
    }

    const existing = await ctx.db
      .query("googleCalendarConnectAttempts")
      .withIndex("by_state", (q) => q.eq("state", args.state))
      .unique();
    if (existing) {
      throw new Error("Google Calendar connection state has already been used");
    }

    await ctx.db.insert("googleCalendarConnectAttempts", {
      ownerId,
      state: args.state,
      expiresAt: now + connectAttemptLifetimeMs,
    });
  },
});

export const validateConnectionAttempt = query({
  args: { state: v.string() },
  handler: async (ctx, args) => {
    const ownerId = await requireUserId(ctx);
    const attempt = await ctx.db
      .query("googleCalendarConnectAttempts")
      .withIndex("by_state", (q) => q.eq("state", args.state))
      .unique();
    return Boolean(
      attempt &&
        attempt.ownerId === ownerId &&
        attempt.expiresAt > Date.now()
    );
  },
});

export const completeConnection = mutation({
  args: {
    state: v.string(),
    email: v.string(),
    timeZone: v.string(),
    refreshToken: v.optional(encryptedRefreshTokenValidator),
  },
  handler: async (ctx, args) => {
    const attempt = await ctx.db
      .query("googleCalendarConnectAttempts")
      .withIndex("by_state", (q) => q.eq("state", args.state))
      .unique();
    if (!attempt || attempt.expiresAt <= Date.now()) {
      throw new Error("Google Calendar connection state is invalid or expired");
    }

    const existing = await ctx.db
      .query("googleCalendarConnections")
      .withIndex("by_owner", (q) => q.eq("ownerId", attempt.ownerId))
      .unique();
    if (!args.refreshToken && !existing) {
      throw new Error("Google did not return a refresh token; reconnect with consent");
    }

    const storedRefreshToken = args.refreshToken ?? (existing
      ? {
          encryptedRefreshToken: existing.encryptedRefreshToken,
          refreshTokenIv: existing.refreshTokenIv,
          refreshTokenAuthTag: existing.refreshTokenAuthTag,
        }
      : undefined);
    if (!storedRefreshToken) {
      throw new Error("Google did not return a refresh token; reconnect with consent");
    }

    const connection = {
      ownerId: attempt.ownerId,
      email: args.email,
      calendarId: "primary",
      timeZone: args.timeZone,
      ...storedRefreshToken,
      connectedAt: Date.now(),
    };
    if (existing) {
      await ctx.db.patch(existing._id, connection);
    } else {
      await ctx.db.insert("googleCalendarConnections", connection);
    }
    const legacySettings = await ctx.db
      .query("settings")
      .withIndex("by_owner", (q) => q.eq("ownerId", attempt.ownerId))
      .first();
    if (legacySettings) {
      await ctx.db.patch(legacySettings._id, {
        googleCalendarId: undefined,
        googleServiceAccountEmail: undefined,
        googlePrivateKey: undefined,
      });
    }
    await ctx.db.delete(attempt._id);
  },
});

export const currentConnection = query({
  args: {},
  handler: async (ctx) => {
    const ownerId = await requireUserId(ctx);
    const connection = await ctx.db
      .query("googleCalendarConnections")
      .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
      .unique();
    if (!connection) {
      return null;
    }
    return {
      email: connection.email,
      calendarId: connection.calendarId,
      timeZone: connection.timeZone,
      connectedAt: connection.connectedAt,
    };
  },
});

export const deleteForOwner = internalMutation({
  args: { ownerId: v.id("users") },
  handler: async (ctx, args) => {
    const connection = await ctx.db
      .query("googleCalendarConnections")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId))
      .unique();
    if (connection) {
      await ctx.db.delete(connection._id);
    }
  },
});

export const getForOwner = internalQuery({
  args: { ownerId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("googleCalendarConnections")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId))
      .unique();
  },
});
