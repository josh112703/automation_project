import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx, MutationCtx, QueryCtx } from "../_generated/server";

export async function getFirebaseUserId(
  ctx: QueryCtx | MutationCtx,
  tokenIdentifier: string
): Promise<Id<"users"> | null> {
  const mapping = await ctx.db
    .query("firebaseUserMappings")
    .withIndex("by_token_identifier", (q) =>
      q.eq("tokenIdentifier", tokenIdentifier)
    )
    .unique();
  return mapping?.userId ?? null;
}

export async function requireUserId(
  ctx: QueryCtx | MutationCtx | ActionCtx
): Promise<Id<"users">> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error("Not authenticated");
  }
  if (identity.email && identity.emailVerified === false) {
    throw new Error("Verify your email address before continuing");
  }

  const userId =
    "db" in ctx
      ? await getFirebaseUserId(ctx, identity.tokenIdentifier)
      : await ctx.runQuery(internal.users.getFirebaseUserIdForTokenIdentifier, {
          tokenIdentifier: identity.tokenIdentifier,
        });
  if (!userId) {
    throw new Error("Your Firebase account profile is not ready. Refresh and try again.");
  }
  return userId;
}
