import { v } from "convex/values";
import {
  internalQuery,
  mutation,
  query,
} from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import {
  getFirebaseUserId as findFirebaseUserId,
  requireUserId,
} from "./lib/auth";

export const currentUser = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (
      !identity ||
      (identity.email && identity.emailVerified === false)
    ) {
      return null;
    }
    const userId = await findFirebaseUserId(ctx, identity.tokenIdentifier);
    return userId ? await ctx.db.get(userId) : null;
  },
});

export const getFirebaseUserIdForTokenIdentifier = internalQuery({
  args: { tokenIdentifier: v.string() },
  handler: async (ctx, args) => {
    const mapping = await ctx.db
      .query("firebaseUserMappings")
      .withIndex("by_token_identifier", (q) =>
        q.eq("tokenIdentifier", args.tokenIdentifier)
      )
      .unique();
    return mapping?.userId ?? null;
  },
});

export const ensureFirebaseUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }
    if (identity.email && identity.emailVerified === false) {
      throw new Error("Verify your email address before continuing");
    }

    const existingMapping = await ctx.db
      .query("firebaseUserMappings")
      .withIndex("by_token_identifier", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier)
      )
      .unique();
    if (existingMapping) {
      const existingUser = await ctx.db.get(existingMapping.userId);
      if (!existingUser) {
        throw new Error("The account profile is missing. Contact support.");
      }
      return existingUser;
    }

    const email = identity.email?.trim().toLowerCase();
    let userId: Id<"users"> | undefined;
    if (email && identity.emailVerified) {
      const matchingUsers = await ctx.db
        .query("users")
        .withIndex("email", (q) => q.eq("email", email))
        .take(2);
      if (matchingUsers.length > 1) {
        throw new Error(
          "More than one existing account uses this verified email. Contact support to link your account."
        );
      }
      userId = matchingUsers[0]?._id;
    }

    if (!userId) {
      userId = await ctx.db.insert("users", {
        ...(identity.name ? { name: identity.name } : {}),
        ...(email ? { email } : {}),
        ...(identity.emailVerified ? { emailVerificationTime: Date.now() } : {}),
      });
    } else {
      const existingUser = await ctx.db.get(userId);
      if (!existingUser) {
        throw new Error("The existing account profile is missing. Contact support.");
      }
      await ctx.db.patch(userId, {
        ...(email ? { email } : {}),
        ...(identity.emailVerified
          ? { emailVerificationTime: existingUser.emailVerificationTime ?? Date.now() }
          : {}),
        ...(!existingUser.name && identity.name ? { name: identity.name } : {}),
      });
    }

    await ctx.db.insert("firebaseUserMappings", {
      tokenIdentifier: identity.tokenIdentifier,
      userId,
    });
    return await ctx.db.get(userId);
  },
});

export const updateProfile = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const name = args.name.trim();
    if (!name || name.length > 100) {
      throw new Error("Name must be between 1 and 100 characters");
    }
    await ctx.db.patch(userId, { name });
    return null;
  },
});
