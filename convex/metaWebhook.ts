"use node";

import { v } from "convex/values";
import { internal } from "./_generated/api";
import { env, internalAction } from "./_generated/server";
import { decryptAes256GcmToken } from "./lib/crypto";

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

    let aiResponse;
    try {
      aiResponse = await ctx.runAction(
        internal.aiAction.processMessageForOwner,
        {
          ownerId: connection.ownerId,
          sender: args.senderId,
          content: args.content,
          platform: args.platform,
          messageId,
        }
      );
    } catch (error) {
      await ctx.runMutation(internal.messages.releaseProviderMessage, {
        providerMessageKey,
      });
      throw error;
    }

    if (!aiResponse.response) {
      return null;
    }

    const graphApiVersion = env.META_GRAPH_API_VERSION;
    if (!graphApiVersion) {
      throw new Error("Meta messaging credentials are not configured");
    }
    const pageAccessToken = decryptAes256GcmToken(
      connection.encryptedAccessToken,
      connection.accessTokenIv,
      connection.accessTokenAuthTag,
      env.META_TOKEN_ENCRYPTION_KEY,
      "Meta messaging credentials are not configured"
    );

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
    return null;
  },
});
