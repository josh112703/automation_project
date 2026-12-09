import { v } from "convex/values";
import { internalQuery, mutation, query } from "./_generated/server";
import { requireUserId } from "./lib/auth";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const ownerId = await requireUserId(ctx);
    return await ctx.db
      .query("templates")
      .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
      .collect();
  },
});

export const listActive = query({
  args: {},
  handler: async (ctx) => {
    const ownerId = await requireUserId(ctx);
    return await ctx.db
      .query("templates")
      .withIndex("by_owner_active", (q) =>
        q.eq("ownerId", ownerId).eq("active", true)
      )
      .collect();
  },
});

export const listActiveForOwner = internalQuery({
  args: { ownerId: v.id("users") },
  handler: async (ctx, args) =>
    await ctx.db
      .query("templates")
      .withIndex("by_owner_active", (q) =>
        q.eq("ownerId", args.ownerId).eq("active", true)
      )
      .collect(),
});

export const create = mutation({
  args: {
    name: v.string(),
    triggerKeyword: v.string(),
    replyText: v.string(),
    active: v.boolean(),
  },
  handler: async (ctx, args) => {
    const ownerId = await requireUserId(ctx);
    return await ctx.db.insert("templates", { ...args, ownerId });
  },
});

export const update = mutation({
  args: {
    templateId: v.id("templates"),
    name: v.optional(v.string()),
    triggerKeyword: v.optional(v.string()),
    replyText: v.optional(v.string()),
    active: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const ownerId = await requireUserId(ctx);
    const template = await ctx.db.get(args.templateId);
    if (!template || template.ownerId !== ownerId) {
      throw new Error("Template not found");
    }
    const { templateId, ...updates } = args;
    await ctx.db.patch(templateId, updates);
  },
});

export const remove = mutation({
  args: {
    templateId: v.id("templates"),
  },
  handler: async (ctx, args) => {
    const ownerId = await requireUserId(ctx);
    const template = await ctx.db.get(args.templateId);
    if (!template || template.ownerId !== ownerId) {
      throw new Error("Template not found");
    }
    await ctx.db.delete(args.templateId);
  },
});
