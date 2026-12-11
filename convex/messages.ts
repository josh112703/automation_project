import { v } from "convex/values";
import { internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { requireUserId } from "./lib/auth";

export const count = query({
  args: {},
  handler: async (ctx): Promise<number> => {
    const ownerId = await requireUserId(ctx);
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_owner_timestamp", (q) => q.eq("ownerId", ownerId))
      .collect();
    return messages.length;
  },
});

export const list = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args): Promise<Doc<"messages">[]> => {
    const ownerId = await requireUserId(ctx);
    const limit = Math.min(Math.max(Math.trunc(args.limit ?? 50), 1), 1000);
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_owner_timestamp", (q) => q.eq("ownerId", ownerId))
      .order("desc")
      .take(limit);
    return messages;
  },
});

export const send = mutation({
  args: {
    sender: v.string(),
    content: v.string(),
    direction: v.union(v.literal("incoming"), v.literal("outgoing")),
    platform: v.union(
      v.literal("web"),
      v.literal("whatsapp"),
      v.literal("messenger"),
      v.literal("instagram")
    ),
  },
  handler: async (ctx, args): Promise<Id<"messages">> => {
    const ownerId = await requireUserId(ctx);
    return await ctx.runMutation(internal.messages.sendForOwner, {
      ...args,
      ownerId,
    });
  },
});

export const sendForOwner = internalMutation({
  args: {
    ownerId: v.id("users"),
    sender: v.string(),
    content: v.string(),
    direction: v.union(v.literal("incoming"), v.literal("outgoing")),
    platform: v.union(
      v.literal("web"),
      v.literal("whatsapp"),
      v.literal("messenger"),
      v.literal("instagram")
    ),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("messages", {
      ownerId: args.ownerId,
      sender: args.sender,
      content: args.content,
      direction: args.direction,
      timestamp: Date.now(),
      platform: args.platform,
      status: args.direction === "outgoing" ? "replied" : "received",
    });
  },
});

export const receiveProviderMessage = internalMutation({
  args: {
    ownerId: v.id("users"),
    sender: v.string(),
    content: v.string(),
    platform: v.union(v.literal("messenger"), v.literal("instagram")),
    providerMessageKey: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("messages")
      .withIndex("by_provider_message_key", (q) =>
        q.eq("providerMessageKey", args.providerMessageKey)
      )
      .unique();
    if (existing) {
      const now = Date.now();
      const processed = existing.providerReplyDelivered === true;
      const currentlyProcessing =
        existing.providerProcessingUntil !== undefined &&
        existing.providerProcessingUntil > now;
      if (!processed && !currentlyProcessing) {
        await ctx.db.patch(existing._id, {
          providerProcessingUntil: now + 5 * 60 * 1000,
        });
      }
      return {
        messageId: existing._id,
        providerReply: existing.providerReply ?? null,
        processed,
        shouldProcess:
          !processed && !currentlyProcessing && existing.providerReply === undefined,
        shouldSend:
          !processed && !currentlyProcessing && existing.providerReply !== undefined,
      };
    }

    const now = Date.now();
    const messageId = await ctx.db.insert("messages", {
      ownerId: args.ownerId,
      sender: args.sender,
      content: args.content,
      direction: "incoming",
      timestamp: now,
      platform: args.platform,
      status: "received",
      providerMessageKey: args.providerMessageKey,
      providerProcessingUntil: now + 5 * 60 * 1000,
    });
    return {
      messageId,
      providerReply: null,
      processed: false,
      shouldProcess: true,
      shouldSend: false,
    };
  },
});

export const saveProviderReply = internalMutation({
  args: {
    providerMessageKey: v.string(),
    ownerId: v.id("users"),
    response: v.string(),
  },
  handler: async (ctx, args) => {
    const message = await ctx.db
      .query("messages")
      .withIndex("by_provider_message_key", (q) =>
        q.eq("providerMessageKey", args.providerMessageKey)
      )
      .unique();
    if (!message || message.ownerId !== args.ownerId) {
      throw new Error("Provider message not found");
    }
    await ctx.db.patch(message._id, {
      providerReply: args.response,
      providerProcessingUntil: Date.now() + 5 * 60 * 1000,
    });
    return null;
  },
});

export const markProviderReplyDelivered = internalMutation({
  args: {
    providerMessageKey: v.string(),
    ownerId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const message = await ctx.db
      .query("messages")
      .withIndex("by_provider_message_key", (q) =>
        q.eq("providerMessageKey", args.providerMessageKey)
      )
      .unique();
    if (!message || message.ownerId !== args.ownerId) {
      throw new Error("Provider message not found");
    }
    await ctx.db.patch(message._id, {
      providerReplyDelivered: true,
      providerProcessingUntil: undefined,
      status: message.providerReply ? "replied" : message.status,
    });
    return null;
  },
});

export const releaseProviderMessageProcessing = internalMutation({
  args: {
    providerMessageKey: v.string(),
    ownerId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const message = await ctx.db
      .query("messages")
      .withIndex("by_provider_message_key", (q) =>
        q.eq("providerMessageKey", args.providerMessageKey)
      )
      .unique();
    if (
      message?.ownerId === args.ownerId &&
      message.providerReplyDelivered !== true
    ) {
      await ctx.db.patch(message._id, {
        providerProcessingUntil: Date.now() + 5 * 60 * 1000,
      });
    }
    return null;
  },
});

export const listForOwner = internalQuery({
  args: {
    ownerId: v.id("users"),
    sender: v.string(),
    platform: v.union(
      v.literal("web"),
      v.literal("whatsapp"),
      v.literal("messenger"),
      v.literal("instagram")
    ),
    incomingOnly: v.optional(v.boolean()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    if (args.incomingOnly) {
      return await ctx.db
        .query("messages")
        .withIndex("by_owner_platform_sender_direction_timestamp", (q) =>
          q
            .eq("ownerId", args.ownerId)
            .eq("platform", args.platform)
            .eq("sender", args.sender)
            .eq("direction", "incoming")
        )
        .order("desc")
        .take(args.limit ?? 50);
    }
    return await ctx.db
      .query("messages")
      .withIndex("by_owner_platform_sender_timestamp", (q) =>
        q
          .eq("ownerId", args.ownerId)
          .eq("platform", args.platform)
          .eq("sender", args.sender)
      )
      .order("desc")
      .take(args.limit ?? 50);
  },
});

export const updateStatusForOwner = internalMutation({
  args: {
    ownerId: v.id("users"),
    messageId: v.id("messages"),
    status: v.union(v.literal("received"), v.literal("replied"), v.literal("flagged")),
  },
  handler: async (ctx, args) => {
    const message = await ctx.db.get(args.messageId);
    if (!message || message.ownerId !== args.ownerId) {
      throw new Error("Message not found");
    }
    await ctx.db.patch(args.messageId, { status: args.status });
  },
});

export const setPendingBookingForOwner = internalMutation({
  args: {
    ownerId: v.id("users"),
    messageId: v.id("messages"),
    date: v.string(),
    time: v.string(),
  },
  handler: async (ctx, args) => {
    const message = await ctx.db.get(args.messageId);
    if (!message || message.ownerId !== args.ownerId || message.direction !== "incoming") {
      throw new Error("Incoming message not found");
    }
    await ctx.db.patch(args.messageId, {
      pendingBookingDate: args.date,
      pendingBookingTime: args.time,
      pendingBookingUntil: Date.now() + 30 * 60 * 1000,
    });
    return null;
  },
});

export const clearPendingBookingForOwner = internalMutation({
  args: {
    ownerId: v.id("users"),
    messageId: v.id("messages"),
  },
  handler: async (ctx, args) => {
    const message = await ctx.db.get(args.messageId);
    if (message?.ownerId === args.ownerId) {
      await ctx.db.patch(args.messageId, {
        pendingBookingDate: undefined,
        pendingBookingTime: undefined,
        pendingBookingUntil: undefined,
      });
    }
    return null;
  },
});
