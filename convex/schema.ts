import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const legacyAuthTables = {
  users: defineTable({
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    email: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phone: v.optional(v.string()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
  })
    .index("email", ["email"])
    .index("phone", ["phone"]),
  authSessions: defineTable({
    userId: v.id("users"),
    expirationTime: v.number(),
  }).index("userId", ["userId"]),
  authAccounts: defineTable({
    userId: v.id("users"),
    provider: v.string(),
    providerAccountId: v.string(),
    secret: v.optional(v.string()),
    emailVerified: v.optional(v.string()),
    phoneVerified: v.optional(v.string()),
  })
    .index("userIdAndProvider", ["userId", "provider"])
    .index("providerAndAccountId", ["provider", "providerAccountId"]),
  authRefreshTokens: defineTable({
    sessionId: v.id("authSessions"),
    expirationTime: v.number(),
    firstUsedTime: v.optional(v.number()),
    parentRefreshTokenId: v.optional(v.id("authRefreshTokens")),
  })
    .index("sessionId", ["sessionId"])
    .index("sessionIdAndParentRefreshTokenId", [
      "sessionId",
      "parentRefreshTokenId",
    ]),
  authVerificationCodes: defineTable({
    accountId: v.id("authAccounts"),
    provider: v.string(),
    code: v.string(),
    expirationTime: v.number(),
    verifier: v.optional(v.string()),
    emailVerified: v.optional(v.string()),
    phoneVerified: v.optional(v.string()),
  })
    .index("accountId", ["accountId"])
    .index("code", ["code"]),
  authVerifiers: defineTable({
    sessionId: v.optional(v.id("authSessions")),
    signature: v.optional(v.string()),
  }).index("signature", ["signature"]),
  authRateLimits: defineTable({
    identifier: v.string(),
    lastAttemptTime: v.number(),
    attemptsLeft: v.number(),
  }).index("identifier", ["identifier"]),
};

export default defineSchema({
  ...legacyAuthTables,
  firebaseUserMappings: defineTable({
    tokenIdentifier: v.string(),
    userId: v.id("users"),
  })
    .index("by_token_identifier", ["tokenIdentifier"])
    .index("by_user", ["userId"]),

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
    providerReply: v.optional(v.string()),
    providerReplyDelivered: v.optional(v.boolean()),
    providerProcessingUntil: v.optional(v.number()),
    pendingBookingDate: v.optional(v.string()),
    pendingBookingTime: v.optional(v.string()),
    pendingBookingUntil: v.optional(v.number()),
  })
    .index("by_owner_timestamp", ["ownerId", "timestamp"])
    .index("by_owner_platform_sender_timestamp", [
      "ownerId",
      "platform",
      "sender",
      "timestamp",
    ])
    .index("by_owner_platform_sender_direction_timestamp", [
      "ownerId",
      "platform",
      "sender",
      "direction",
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
    .index("by_owner_date", ["ownerId", "date"])
    .index("by_owner_date_time_status", ["ownerId", "date", "timeSlot", "status"]),

  settings: defineTable({
    ownerId: v.optional(v.id("users")),
    systemInstruction: v.string(),
    businessInfo: v.optional(v.string()),
    businessInfoConfigured: v.optional(v.boolean()),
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
