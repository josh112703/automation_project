import { v } from "convex/values";
import { internalQuery, mutation, query } from "./_generated/server";
import { requireUserId } from "./lib/auth";

const connectAttemptLifetimeMs = 10 * 60 * 1000;

export const beginConnection = mutation({
  args: { state: v.string() },
  handler: async (ctx, args) => {
    const ownerId = await requireUserId(ctx);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(args.state)) {
      throw new Error("Invalid Facebook connection state");
    }

    const now = Date.now();
    const attempts = await ctx.db
      .query("facebookConnectAttempts")
      .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
      .take(20);
    let activeAttempts = 0;
    for (const attempt of attempts) {
      if (attempt.expiresAt <= now) {
        await ctx.db.delete(attempt._id);
      } else {
        activeAttempts++;
      }
    }
    if (activeAttempts >= 5) {
      throw new Error("Too many pending Facebook connection attempts");
    }

    const existing = await ctx.db
      .query("facebookConnectAttempts")
      .withIndex("by_state", (q) => q.eq("state", args.state))
      .unique();
    if (existing) {
      throw new Error("Facebook connection state has already been used");
    }

    await ctx.db.insert("facebookConnectAttempts", {
      ownerId,
      state: args.state,
      expiresAt: now + connectAttemptLifetimeMs,
    });
  },
});

export const completeConnection = mutation({
  args: {
    state: v.string(),
    pages: v.array(
      v.object({
        pageId: v.string(),
        pageName: v.string(),
        instagramAccountId: v.optional(v.string()),
        instagramUsername: v.optional(v.string()),
        encryptedAccessToken: v.string(),
        accessTokenIv: v.string(),
        accessTokenAuthTag: v.string(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const attempt = await ctx.db
      .query("facebookConnectAttempts")
      .withIndex("by_state", (q) => q.eq("state", args.state))
      .unique();
    if (!attempt || attempt.expiresAt <= Date.now()) {
      throw new Error("Facebook connection state is invalid or expired");
    }
    if (args.pages.length === 0 || args.pages.length > 100) {
      throw new Error("No Facebook Pages were returned or too many Pages were selected");
    }

    for (const page of args.pages) {
      const pageConnection = await ctx.db
        .query("facebookConnections")
        .withIndex("by_page_id", (q) => q.eq("pageId", page.pageId))
        .unique();
      if (pageConnection && pageConnection.ownerId !== attempt.ownerId) {
        throw new Error("This Facebook Page is already connected to another account");
      }
      if (page.instagramAccountId) {
        const instagramConnection = await ctx.db
          .query("facebookConnections")
          .withIndex("by_instagram_account_id", (q) =>
            q.eq("instagramAccountId", page.instagramAccountId)
          )
          .unique();
        if (
          instagramConnection &&
          (instagramConnection.ownerId !== attempt.ownerId ||
            instagramConnection.pageId !== page.pageId)
        ) {
          throw new Error(
            "This Instagram account is already connected to another account"
          );
        }
      }

      const existing = await ctx.db
        .query("facebookConnections")
        .withIndex("by_owner_and_page_id", (q) =>
          q.eq("ownerId", attempt.ownerId).eq("pageId", page.pageId)
        )
        .unique();
      if (existing) {
        await ctx.db.patch(existing._id, {
          pageName: page.pageName,
          instagramAccountId: page.instagramAccountId,
          instagramUsername: page.instagramUsername,
          encryptedAccessToken: page.encryptedAccessToken,
          accessTokenIv: page.accessTokenIv,
          accessTokenAuthTag: page.accessTokenAuthTag,
          connectedAt: Date.now(),
        });
      } else {
        await ctx.db.insert("facebookConnections", {
          ownerId: attempt.ownerId,
          pageId: page.pageId,
          pageName: page.pageName,
          ...(page.instagramAccountId
            ? {
                instagramAccountId: page.instagramAccountId,
                ...(page.instagramUsername
                  ? { instagramUsername: page.instagramUsername }
                  : {}),
              }
            : {}),
          encryptedAccessToken: page.encryptedAccessToken,
          accessTokenIv: page.accessTokenIv,
          accessTokenAuthTag: page.accessTokenAuthTag,
          connectedAt: Date.now(),
        });
      }
    }

    await ctx.db.delete(attempt._id);
    return args.pages.length;
  },
});

export const validateConnectionAttempt = query({
  args: { state: v.string() },
  handler: async (ctx, args) => {
    const ownerId = await requireUserId(ctx);
    const attempt = await ctx.db
      .query("facebookConnectAttempts")
      .withIndex("by_state", (q) => q.eq("state", args.state))
      .unique();
    return Boolean(
      attempt &&
        attempt.ownerId === ownerId &&
        attempt.expiresAt > Date.now()
    );
  },
});

export const listConnections = query({
  args: {},
  handler: async (ctx) => {
    const ownerId = await requireUserId(ctx);
    const connections = await ctx.db
      .query("facebookConnections")
      .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
      .collect();
    return connections.map(
      ({ pageId, pageName, instagramAccountId, instagramUsername, connectedAt }) => ({
        pageId,
        pageName,
        instagramAccountId: instagramAccountId ?? null,
        instagramUsername: instagramUsername ?? null,
        connectedAt,
      })
    );
  },
});

export const getConnectionForChannel = internalQuery({
  args: {
    channelId: v.string(),
    platform: v.union(v.literal("messenger"), v.literal("instagram")),
  },
  handler: async (ctx, args) => {
    const connection =
      args.platform === "messenger"
        ? await ctx.db
            .query("facebookConnections")
            .withIndex("by_page_id", (q) => q.eq("pageId", args.channelId))
            .unique()
        : await ctx.db
            .query("facebookConnections")
            .withIndex("by_instagram_account_id", (q) =>
              q.eq("instagramAccountId", args.channelId)
            )
            .unique();
    return connection ?? null;
  },
});

export const disconnectPage = mutation({
  args: { pageId: v.string() },
  handler: async (ctx, args) => {
    const ownerId = await requireUserId(ctx);
    const connection = await ctx.db
      .query("facebookConnections")
      .withIndex("by_owner_and_page_id", (q) =>
        q.eq("ownerId", ownerId).eq("pageId", args.pageId)
      )
      .unique();
    if (connection) {
      await ctx.db.delete(connection._id);
    }
    return null;
  },
});
