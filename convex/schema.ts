import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

export default defineSchema({
  ...authTables,
  messages: defineTable({
    ownerId: v.optional(v.id("users")),
    sender: v.string(),
    content: v.string(),
    direction: v.union(v.literal("incoming"), v.literal("outgoing")),
    timestamp: v.number(),
    platform: v.union(
      v.literal("web"),
      v.literal("whatsapp"),
      v.literal("messenger"),
      v.literal("instagram")
    ),
    status: v.union(v.literal("received"), v.literal("replied"), v.literal("flagged")),
    providerMessageKey: v.optional(v.string()),
  })
    .index("by_timestamp", ["timestamp"])
    .index("by_sender", ["sender"])
    .index("by_owner_timestamp", ["ownerId", "timestamp"])
    .index("by_owner_platform_sender_timestamp", [
      "ownerId",
      "platform",
      "sender",
      "timestamp",
    ])
    .index("by_provider_message_key", ["providerMessageKey"]),

  templates: defineTable({
    ownerId: v.optional(v.id("users")),
    name: v.string(),
    triggerKeyword: v.string(),
    replyText: v.string(),
    active: v.boolean(),
  })
    .index("by_active", ["active"])
    .index("by_trigger", ["triggerKeyword"])
    .index("by_owner", ["ownerId"])
    .index("by_owner_active", ["ownerId", "active"]),

  appointments: defineTable({
    ownerId: v.optional(v.id("users")),
    clientName: v.string(),
    clientContact: v.string(),
    date: v.string(),
    timeSlot: v.string(),
    status: v.union(v.literal("scheduled"), v.literal("cancelled"), v.literal("completed")),
    googleCalendarEventId: v.optional(v.string()),
    syncedWithGoogle: v.optional(v.boolean()),
  })
    .index("by_date", ["date"])
    .index("by_status", ["status"])
    .index("by_owner_date", ["ownerId", "date"]),

  settings: defineTable({
    ownerId: v.optional(v.id("users")),
    systemInstruction: v.string(),
    operatingHours: v.string(),
    slotDurationMinutes: v.number(),
    googleCalendarId: v.optional(v.string()),
    googleServiceAccountEmail: v.optional(v.string()),
    googlePrivateKey: v.optional(v.string()),
    googleWebhookSecret: v.optional(v.string()),
    integrationTokenHash: v.optional(v.string()),
  })
    .index("by_owner", ["ownerId"])
    .index("by_integration_token", ["integrationTokenHash"])
    .index("by_google_webhook_secret", ["googleWebhookSecret"]),

  facebookConnectAttempts: defineTable({
    ownerId: v.id("users"),
    state: v.string(),
    expiresAt: v.number(),
  })
    .index("by_state", ["state"])
    .index("by_owner", ["ownerId"]),

  facebookConnections: defineTable({
    ownerId: v.id("users"),
    pageId: v.string(),
    pageName: v.string(),
    instagramAccountId: v.optional(v.string()),
    instagramUsername: v.optional(v.string()),
    encryptedAccessToken: v.string(),
    accessTokenIv: v.string(),
    accessTokenAuthTag: v.string(),
    connectedAt: v.number(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_owner_and_page_id", ["ownerId", "pageId"])
    .index("by_page_id", ["pageId"])
    .index("by_instagram_account_id", ["instagramAccountId"]),

  googleCalendarConnectAttempts: defineTable({
    ownerId: v.id("users"),
    state: v.string(),
    expiresAt: v.number(),
  })
    .index("by_state", ["state"])
    .index("by_owner", ["ownerId"]),

  googleCalendarConnections: defineTable({
    ownerId: v.id("users"),
    email: v.string(),
    calendarId: v.string(),
    timeZone: v.optional(v.string()),
    encryptedRefreshToken: v.string(),
    refreshTokenIv: v.string(),
    refreshTokenAuthTag: v.string(),
    connectedAt: v.number(),
  }).index("by_owner", ["ownerId"]),

  legacyDataClaims: defineTable({
    ownerId: v.id("users"),
    tableIndex: v.number(),
    cursor: v.optional(v.string()),
    status: v.union(v.literal("in_progress"), v.literal("complete")),
  }),
});
