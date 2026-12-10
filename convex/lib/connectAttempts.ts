import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

const CONNECT_ATTEMPT_LIFETIME_MS = 10 * 60 * 1000;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type ConnectAttemptTable =
  | "facebookConnectAttempts"
  | "googleCalendarConnectAttempts";

export async function beginConnectAttempt(
  ctx: MutationCtx,
  table: ConnectAttemptTable,
  ownerId: Id<"users">,
  state: string,
  providerLabel: string
) {
  if (!UUID_PATTERN.test(state)) {
    throw new Error(`Invalid ${providerLabel} connection state`);
  }

  const now = Date.now();
  const attempts = await ctx.db
    .query(table)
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
    throw new Error(`Too many pending ${providerLabel} connection attempts`);
  }

  const existing = await ctx.db
    .query(table)
    .withIndex("by_state", (q) => q.eq("state", state))
    .unique();
  if (existing) {
    throw new Error(`${providerLabel} connection state has already been used`);
  }

  await ctx.db.insert(table, {
    ownerId,
    state,
    expiresAt: now + CONNECT_ATTEMPT_LIFETIME_MS,
  });
}

export async function hasValidConnectAttempt(
  ctx: QueryCtx,
  table: ConnectAttemptTable,
  ownerId: Id<"users">,
  state: string
) {
  const attempt = await ctx.db
    .query(table)
    .withIndex("by_state", (q) => q.eq("state", state))
    .unique();
  return Boolean(
    attempt && attempt.ownerId === ownerId && attempt.expiresAt > Date.now()
  );
}
