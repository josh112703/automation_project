import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { requireUserId } from "./lib/auth";
import {
  DEFAULT_BUSINESS_INFO,
  DEFAULT_SYSTEM_INSTRUCTION,
} from "./aiSettingsDefaults";

const MAX_BUSINESS_INFO_LENGTH = 5000;
const MAX_SYSTEM_INSTRUCTION_LENGTH = 4000;
const MAX_GOOGLE_WEBHOOK_SECRET_LENGTH = 256;

const defaultSettings = {
  systemInstruction: DEFAULT_SYSTEM_INSTRUCTION,
  businessInfo: DEFAULT_BUSINESS_INFO,
  businessInfoConfigured: false,
  operatingHours: "09:00-17:00",
  slotDurationMinutes: 30,
};

async function findSettings(ctx: QueryCtx | MutationCtx, ownerId: Id<"users">) {
  return await ctx.db
    .query("settings")
    .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
    .order("desc")
    .first();
}

export const get = query({
  args: {},
  handler: async (ctx) => {
    const ownerId = await requireUserId(ctx);
    const settings = await findSettings(ctx, ownerId);
    if (!settings) {
      return null;
    }
    const safeSettings = { ...settings };
    delete safeSettings.integrationTokenHash;
    delete safeSettings.googlePrivateKey;
    return safeSettings;
  },
});

export const getForOwner = internalQuery({
  args: { ownerId: v.id("users") },
  handler: async (ctx, args) => {
    return await findSettings(ctx, args.ownerId);
  },
});

export const initializeForOwner = internalMutation({
  args: { ownerId: v.id("users") },
  handler: async (ctx, args) => {
    const existing = await findSettings(ctx, args.ownerId);
    if (existing) {
      return existing._id;
    }
    return await ctx.db.insert("settings", {
      ...defaultSettings,
      ownerId: args.ownerId,
    });
  },
});

export const findOwnerByIntegrationToken = internalQuery({
  args: { tokenHash: v.string() },
  handler: async (ctx, args) => {
    const settings = await ctx.db
      .query("settings")
      .withIndex("by_integration_token", (q) =>
        q.eq("integrationTokenHash", args.tokenHash)
      )
      .first();
    return settings?.ownerId ?? null;
  },
});

export const findOwnerByGoogleWebhookSecret = internalQuery({
  args: { secret: v.string() },
  handler: async (ctx, args) => {
    const settings = await ctx.db
      .query("settings")
      .withIndex("by_google_webhook_secret", (q) =>
        q.eq("googleWebhookSecret", args.secret)
      )
      .first();
    return settings?.ownerId ?? null;
  },
});

export const upsert = mutation({
  args: {
    systemInstruction: v.string(),
    businessInfo: v.optional(v.string()),
    operatingHours: v.string(),
    slotDurationMinutes: v.number(),
    googleWebhookSecret: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const ownerId = await requireUserId(ctx);
    const businessInfo = args.businessInfo?.trim();
    const systemInstruction = args.systemInstruction.trim();
    const googleWebhookSecret = args.googleWebhookSecret?.trim();
    if (
      systemInstruction.length > MAX_SYSTEM_INSTRUCTION_LENGTH ||
      (googleWebhookSecret?.length ?? 0) > MAX_GOOGLE_WEBHOOK_SECRET_LENGTH
    ) {
      throw new Error("Settings value is too long");
    }
    if (businessInfo && businessInfo.length > MAX_BUSINESS_INFO_LENGTH) {
      throw new Error(
        `Business information must be ${MAX_BUSINESS_INFO_LENGTH} characters or fewer`
      );
    }

    const operatingHours = args.operatingHours.trim();
    const hoursMatch =
      /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/.exec(
        operatingHours
      );
    if (!hoursMatch) {
      throw new Error("Operating hours must use HH:MM-HH:MM 24-hour format");
    }
    const startMinutes = Number(hoursMatch[1]) * 60 + Number(hoursMatch[2]);
    const endMinutes = Number(hoursMatch[3]) * 60 + Number(hoursMatch[4]);
    if (endMinutes <= startMinutes) {
      throw new Error("Operating hours end time must be after start time");
    }
    if (
      !Number.isInteger(args.slotDurationMinutes) ||
      args.slotDurationMinutes <= 0
    ) {
      throw new Error("Slot duration must be a positive whole number of minutes");
    }

    const patch = {
      systemInstruction,
      ...(businessInfo === undefined
        ? {}
        : { businessInfo, businessInfoConfigured: true }),
      operatingHours,
      slotDurationMinutes: args.slotDurationMinutes,
      googleWebhookSecret: googleWebhookSecret || undefined,
    };
    const existing = await findSettings(ctx, ownerId);
    if (existing) {
      await ctx.db.patch(existing._id, patch);
      return existing._id;
    }
    return await ctx.db.insert("settings", {
      ...defaultSettings,
      ...patch,
      ownerId,
    });
  },
});

export const setIntegrationTokenHash = mutation({
  args: { tokenHash: v.string() },
  handler: async (ctx, args) => {
    const ownerId = await requireUserId(ctx);
    const existing = await findSettings(ctx, ownerId);
    if (existing) {
      await ctx.db.patch(existing._id, { integrationTokenHash: args.tokenHash });
      return existing._id;
    }
    return await ctx.db.insert("settings", {
      ...defaultSettings,
      ownerId,
      integrationTokenHash: args.tokenHash,
    });
  },
});

export const legacyClaimStatus = query({
  args: {},
  handler: async (ctx) => {
    const ownerId = await requireUserId(ctx);
    const claim = await ctx.db.query("legacyDataClaims").first();
    if (!claim) {
      return "not_started" as const;
    }
    if (claim.ownerId !== ownerId) {
      return "claimed_by_another_account" as const;
    }
    return claim.status;
  },
});

export const claimLegacyData = mutation({
  args: {},
  handler: async (ctx) => {
    const ownerId = await requireUserId(ctx);
    const claim = await ctx.db.query("legacyDataClaims").first();
    if (claim) {
      if (claim.ownerId !== ownerId) {
        throw new Error("Legacy records have already been claimed by another account");
      }
      if (claim.status === "in_progress") {
        await ctx.scheduler.runAfter(
          0,
          internal.settings.assignLegacyDataBatch,
          { claimId: claim._id }
        );
      }
      return claim.status;
    }

    const claimId = await ctx.db.insert("legacyDataClaims", {
      ownerId,
      tableIndex: 0,
      status: "in_progress",
    });
    await ctx.scheduler.runAfter(
      0,
      internal.settings.assignLegacyDataBatch,
      { claimId }
    );
    return "in_progress" as const;
  },
});

export const assignLegacyDataBatch = internalMutation({
  args: { claimId: v.id("legacyDataClaims") },
  handler: async (ctx, args) => {
    const claim = await ctx.db.get(args.claimId);
    if (!claim || claim.status !== "in_progress") {
      return;
    }

    const paginationOpts = {
      numItems: 100,
      cursor: claim.cursor ?? null,
    };

    let isDone = false;
    let continueCursor: string | null = null;
    if (claim.tableIndex === 0) {
      const page = await ctx.db.query("messages").order("asc").paginate(paginationOpts);
      for (const doc of page.page) {
        if (doc.ownerId === undefined) {
          await ctx.db.patch(doc._id, { ownerId: claim.ownerId });
        }
      }
      isDone = page.isDone;
      continueCursor = page.continueCursor;
    } else if (claim.tableIndex === 1) {
      const page = await ctx.db.query("templates").order("asc").paginate(paginationOpts);
      for (const doc of page.page) {
        if (doc.ownerId === undefined) {
          await ctx.db.patch(doc._id, { ownerId: claim.ownerId });
        }
      }
      isDone = page.isDone;
      continueCursor = page.continueCursor;
    } else if (claim.tableIndex === 2) {
      const page = await ctx.db.query("appointments").order("asc").paginate(paginationOpts);
      for (const doc of page.page) {
        if (doc.ownerId === undefined) {
          await ctx.db.patch(doc._id, { ownerId: claim.ownerId });
        }
      }
      isDone = page.isDone;
      continueCursor = page.continueCursor;
    } else if (claim.tableIndex === 3) {
      const page = await ctx.db.query("settings").order("asc").paginate(paginationOpts);
      for (const doc of page.page) {
        if (doc.ownerId === undefined) {
          await ctx.db.patch(doc._id, { ownerId: claim.ownerId });
        }
      }
      isDone = page.isDone;
      continueCursor = page.continueCursor;
    } else {
      await ctx.db.patch(args.claimId, {
        status: "complete",
        cursor: undefined,
      });
      return;
    }

    const nextTableIndex = isDone ? claim.tableIndex + 1 : claim.tableIndex;
    const complete = nextTableIndex > 3;
    await ctx.db.patch(args.claimId, {
      tableIndex: nextTableIndex,
      cursor: isDone ? undefined : continueCursor ?? undefined,
      status: complete ? "complete" : "in_progress",
    });

    if (!complete) {
      await ctx.scheduler.runAfter(
        0,
        internal.settings.assignLegacyDataBatch,
        { claimId: args.claimId }
      );
    }
  },
});
