import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

export default defineSchema({
  ...authTables,
  messages: defineTable({
    sender: v.string(),
    content: v.string(),
    direction: v.union(v.literal("incoming"), v.literal("outgoing")),
    timestamp: v.number(),
    platform: v.union(v.literal("web"), v.literal("whatsapp"), v.literal("messenger")),
    status: v.union(v.literal("received"), v.literal("replied"), v.literal("flagged")),
  })
    .index("by_timestamp", ["timestamp"])
    .index("by_sender", ["sender"]),

  templates: defineTable({
    name: v.string(),
    triggerKeyword: v.string(),
    replyText: v.string(),
    active: v.boolean(),
  })
    .index("by_active", ["active"])
    .index("by_trigger", ["triggerKeyword"]),

  appointments: defineTable({
    clientName: v.string(),
    clientContact: v.string(),
    date: v.string(),
    timeSlot: v.string(),
    status: v.union(v.literal("scheduled"), v.literal("cancelled"), v.literal("completed")),
    googleCalendarEventId: v.optional(v.string()),
    syncedWithGoogle: v.optional(v.boolean()),
  })
    .index("by_date", ["date"])
    .index("by_status", ["status"]),

  settings: defineTable({
    systemInstruction: v.string(),
    operatingHours: v.string(),
    slotDurationMinutes: v.number(),
    googleCalendarId: v.optional(v.string()),
    googleServiceAccountEmail: v.optional(v.string()),
    googlePrivateKey: v.optional(v.string()),
    googleWebhookSecret: v.optional(v.string()),
  }),
});
