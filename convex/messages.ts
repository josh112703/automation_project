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
      return null;
    }

    return await ctx.db.insert("messages", {
      ownerId: args.ownerId,
      sender: args.sender,
      content: args.content,
      direction: "incoming",
      timestamp: Date.now(),
      platform: args.platform,
      status: "received",
      providerMessageKey: args.providerMessageKey,
    });
  },
});

export const releaseProviderMessage = internalMutation({
  args: { providerMessageKey: v.string() },
  handler: async (ctx, args) => {
    const message = await ctx.db
      .query("messages")
      .withIndex("by_provider_message_key", (q) =>
        q.eq("providerMessageKey", args.providerMessageKey)
      )
      .unique();
    if (message) {
      await ctx.db.patch(message._id, { providerMessageKey: undefined });
    }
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
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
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
