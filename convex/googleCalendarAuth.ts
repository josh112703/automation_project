import { v } from "convex/values";
import {
  internalQuery,
  internalMutation,
  mutation,
  query,
} from "./_generated/server";
import { requireUserId } from "./lib/auth";
import {
  beginConnectAttempt,
  hasValidConnectAttempt,
} from "./lib/connectAttempts";

const encryptedRefreshTokenValidator = v.object({
  encryptedRefreshToken: v.string(),
  refreshTokenIv: v.string(),
  refreshTokenAuthTag: v.string(),
});

export const beginConnection = mutation({
  args: { state: v.string() },
  handler: async (ctx, args) => {
    const ownerId = await requireUserId(ctx);
    await beginConnectAttempt(
      ctx,
      "googleCalendarConnectAttempts",
      ownerId,
      args.state,
      "Google Calendar"
    );
  },
});

export const validateConnectionAttempt = query({
  args: { state: v.string() },
  handler: async (ctx, args) => {
    const ownerId = await requireUserId(ctx);
    return await hasValidConnectAttempt(
      ctx,
      "googleCalendarConnectAttempts",
      ownerId,
      args.state
    );
  },
});

export const completeConnection = internalMutation({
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
