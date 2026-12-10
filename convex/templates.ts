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
      .take(200);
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
      .take(200),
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
    const name = args.name.trim();
    const triggerKeyword = args.triggerKeyword.trim();
    const replyText = args.replyText.trim();
    if (!name || !triggerKeyword || !replyText) {
      throw new Error("Name, trigger keyword, and reply text are required");
    }
    if (triggerKeyword.length > 100 || replyText.length > 4000) {
      throw new Error("Trigger keyword or reply text is too long");
    }
    const existing = await ctx.db
      .query("templates")
      .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
      .take(200);
    if (
      existing.some(
        (template) =>
          template.active &&
          template.triggerKeyword.trim().toLowerCase() ===
            triggerKeyword.toLowerCase()
      )
    ) {
      throw new Error("An active template already uses this trigger keyword");
    }
    return await ctx.db.insert("templates", {
      name,
      triggerKeyword,
      replyText,
      active: args.active,
      ownerId,
    });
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
    const updates = {
      name: args.name?.trim() ?? template.name,
      triggerKeyword: args.triggerKeyword?.trim() ?? template.triggerKeyword,
      replyText: args.replyText?.trim() ?? template.replyText,
      active: args.active ?? template.active,
    };
    if (!updates.name || !updates.triggerKeyword || !updates.replyText) {
      throw new Error("Name, trigger keyword, and reply text are required");
    }
    if (
      updates.triggerKeyword.length > 100 ||
      updates.replyText.length > 4000
    ) {
      throw new Error("Trigger keyword or reply text is too long");
    }
    const existing = await ctx.db
      .query("templates")
      .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
      .take(200);
    if (
      existing.some(
        (item) =>
          item._id !== args.templateId &&
          item.active &&
          item.triggerKeyword.trim().toLowerCase() ===
            updates.triggerKeyword?.toLowerCase()
      )
    ) {
      throw new Error("An active template already uses this trigger keyword");
    }
    await ctx.db.patch(args.templateId, updates);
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
