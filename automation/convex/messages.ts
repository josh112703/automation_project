import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const list = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const messages = await ctx.db
      .query("messages")
      .order("desc")
      .take(args.limit ?? 50);
    return messages;
  },
});

export const send = mutation({
  args: {
    sender: v.string(),
    content: v.string(),
    direction: v.union(v.literal("incoming"), v.literal("outgoing")),
    platform: v.union(v.literal("web"), v.literal("whatsapp"), v.literal("messenger")),
  },
  handler: async (ctx, args) => {
    const messageId = await ctx.db.insert("messages", {
      sender: args.sender,
      content: args.content,
      direction: args.direction,
      timestamp: Date.now(),
      platform: args.platform,
      status: "received",
    });
    return messageId;
  },
});

export const updateStatus = mutation({
  args: {
    messageId: v.id("messages"),
    status: v.union(v.literal("received"), v.literal("replied"), v.literal("flagged")),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.messageId, { status: args.status });
  },
});
