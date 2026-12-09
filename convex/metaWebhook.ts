"use node";

import { createDecipheriv } from "node:crypto";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { env, internalAction } from "./_generated/server";

export const receiveMessage = internalAction({
  args: {
    channelId: v.string(),
    senderId: v.string(),
    content: v.string(),
    eventKey: v.string(),
    platform: v.union(v.literal("messenger"), v.literal("instagram")),
  },
  handler: async (ctx, args) => {
    const connection = await ctx.runQuery(
      internal.facebook.getConnectionForChannel,
      { channelId: args.channelId, platform: args.platform }
    );
    if (!connection) {
      console.warn("Ignoring Meta message for an unconnected channel.");
      return null;
    }

    const providerMessageKey = `meta:${args.eventKey}`;
    const messageId = await ctx.runMutation(
      internal.messages.receiveProviderMessage,
      {
        ownerId: connection.ownerId,
        sender: args.senderId,
        content: args.content,
        platform: args.platform,
        providerMessageKey,
      }
    );
    if (!messageId) {
      return null;
    }

    try {
      const aiResponse = await ctx.runAction(
        internal.aiAction.processMessageForOwner,
        {
          ownerId: connection.ownerId,
          sender: args.senderId,
          content: args.content,
          platform: args.platform,
          messageId,
        }
      );
      if (!aiResponse.response) {
        return null;
      }

      const encryptionKey = env.META_TOKEN_ENCRYPTION_KEY;
      const graphApiVersion = env.META_GRAPH_API_VERSION;
      const key = encryptionKey
        ? Buffer.from(encryptionKey, "base64")
        : Buffer.alloc(0);
      if (key.length !== 32 || !graphApiVersion) {
        throw new Error("Meta messaging credentials are not configured");
      }
      const decipher = createDecipheriv(
        "aes-256-gcm",
        key,
        Buffer.from(connection.accessTokenIv, "base64url")
      );
      decipher.setAuthTag(Buffer.from(connection.accessTokenAuthTag, "base64url"));
      const pageAccessToken = Buffer.concat([
        decipher.update(Buffer.from(connection.encryptedAccessToken, "base64url")),
        decipher.final(),
      ]).toString("utf8");

      const url = new URL(
        `https://graph.facebook.com/${graphApiVersion}/${args.channelId}/messages`
      );
      url.searchParams.set("access_token", pageAccessToken);
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messaging_type: "RESPONSE",
          recipient: { id: args.senderId },
          message: { text: aiResponse.response },
        }),
      });
      if (!response.ok) {
        throw new Error(`Meta could not send the reply (${response.status})`);
      }
    } catch (error) {
      await ctx.runMutation(internal.messages.releaseProviderMessage, {
        providerMessageKey,
      });
      throw error;
    }
    return null;
  },
});
