import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action, type ActionCtx } from "./_generated/server";

const encryptedRefreshTokenValidator = v.object({
  encryptedRefreshToken: v.string(),
  refreshTokenIv: v.string(),
  refreshTokenAuthTag: v.string(),
});

const facebookPageValidator = v.object({
  pageId: v.string(),
  pageName: v.string(),
  instagramAccountId: v.optional(v.string()),
  instagramUsername: v.optional(v.string()),
  encryptedAccessToken: v.string(),
  accessTokenIv: v.string(),
  accessTokenAuthTag: v.string(),
});

export const completeFacebookConnection = action({
  args: {
    state: v.string(),
    cookieState: v.string(),
    pages: v.array(facebookPageValidator),
  },
  handler: async (ctx: ActionCtx, args): Promise<number> => {
    if (!args.state || args.state !== args.cookieState) {
      throw new Error("Facebook connection state is invalid or expired");
    }
    return await ctx.runMutation(internal.facebook.completeConnection, {
      state: args.state,
      pages: args.pages,
    });
  },
});

export const completeGoogleCalendarConnection = action({
  args: {
    state: v.string(),
    cookieState: v.string(),
    email: v.string(),
    timeZone: v.string(),
    refreshToken: v.optional(encryptedRefreshTokenValidator),
  },
  handler: async (ctx: ActionCtx, args): Promise<null> => {
    if (!args.state || args.state !== args.cookieState) {
      throw new Error("Google Calendar connection state is invalid or expired");
    }
    return await ctx.runMutation(internal.googleCalendarAuth.completeConnection, {
      state: args.state,
      email: args.email,
      timeZone: args.timeZone,
      refreshToken: args.refreshToken,
    });
  },
});
