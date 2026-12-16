"use node";

import { createHash } from "node:crypto";
import { v } from "convex/values";
import { action, type ActionCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";

function hashToken(token: string) {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

async function requireIntegrationOwner(
  ctx: ActionCtx,
  token: string
): Promise<Id<"users">> {
  if (token.length < 32 || token.length > 256) {
    throw new Error("Invalid integration token");
  }
  const ownerId = await ctx.runQuery(
    internal.settings.findOwnerByIntegrationToken,
    { tokenHash: hashToken(token) }
  );
  if (!ownerId) {
    throw new Error("Invalid integration token");
  }
  return ownerId;
}

export const receiveMessage = action({
  args: {
    token: v.string(),
    sender: v.string(),
    content: v.string(),
    platform: v.union(
      v.literal("web"),
      v.literal("whatsapp"),
      v.literal("messenger"),
      v.literal("instagram")
    ),
  },
  handler: async (ctx, args): Promise<{
    success: true;
    messageId: Id<"messages">;
    response: string;
  }> => {
    const ownerId = await requireIntegrationOwner(ctx, args.token);
    if (args.sender.trim().length > 200 || args.content.trim().length > 8000) {
      throw new Error("Sender or message is too long");
    }
    const messageId = await ctx.runMutation(
      internal.messages.sendForOwner,
      {
        ownerId,
        sender: args.sender,
        content: args.content,
        direction: "incoming",
        platform: args.platform,
      }
    );
    const result = await ctx.runAction(
      internal.aiAction.processMessageForOwner,
      {
        ownerId,
        sender: args.sender,
        content: args.content,
        platform: args.platform,
        messageId,
      }
    );
    return { success: true, messageId, response: result.response };
  },
});

export const checkSlot = action({
  args: {
    token: v.string(),
    date: v.string(),
  },
  handler: async (
    ctx,
    args
  ): Promise<{ slots: string[]; timeZone: string }> => {
    const ownerId = await requireIntegrationOwner(ctx, args.token);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(args.date) || args.date < "2000-01-01" || args.date > "2100-12-31") {
      throw new Error("Invalid date");
    }
    const connection = await ctx.runQuery(
      internal.googleCalendarAuth.getForOwner,
      { ownerId }
    );
    const timeZone = connection?.timeZone ?? "UTC";
    try {
      const slots = await ctx.runAction(
        internal.googleCalendar.getAvailableSlots,
        {
          ownerId,
          date: args.date,
        }
      );
      return { slots, timeZone };
    } catch (error) {
      console.error(
        "Google Calendar slot check failed; using local availability:",
        error
      );
      const slots = await ctx.runQuery(
        internal.scheduler.getAvailableSlotsForOwner,
        {
          ownerId,
          date: args.date,
        }
      );
      return { slots, timeZone };
    }
  },
});

export const verifyGoogleWebhook = action({
  args: { secret: v.string() },
  handler: async (ctx, args): Promise<boolean> => {
    if (!args.secret) {
      return false;
    }
    const ownerId = await ctx.runQuery(
      internal.settings.findOwnerByGoogleWebhookSecret,
      { secret: args.secret }
    );
    return ownerId !== null;
  },
});
