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
    const received = await ctx.runMutation(
      internal.messages.receiveProviderMessage,
      {
        ownerId: connection.ownerId,
        sender: args.senderId,
        content: args.content,
        platform: args.platform,
        providerMessageKey,
      }
    );
    if (received.processed) {
      return null;
    }

    if (received.shouldProcess || received.shouldSend) {
      try {
        let reply = received.providerReply ?? "";
        if (received.shouldProcess) {
          const aiResponse = await ctx.runAction(
            internal.aiAction.processMessageForOwner,
            {
              ownerId: connection.ownerId,
              sender: args.senderId,
              content: args.content,
              platform: args.platform,
              messageId: received.messageId,
            }
          );
          reply = aiResponse.response;
          await ctx.runMutation(internal.messages.saveProviderReply, {
            providerMessageKey,
            ownerId: connection.ownerId,
            response: reply,
          });
        }
        if (reply) {
          await sendMetaReply(connection, args.channelId, args.senderId, reply);
        }
        await ctx.runMutation(internal.messages.markProviderReplyDelivered, {
          providerMessageKey,
          ownerId: connection.ownerId,
        });
      } catch (error) {
        await ctx.runMutation(
          internal.messages.releaseProviderMessageProcessing,
          { providerMessageKey, ownerId: connection.ownerId }
        );
        throw error;
      }
    }
    return null;
  },
});

async function sendMetaReply(
  connection: {
    encryptedAccessToken: string;
    accessTokenIv: string;
    accessTokenAuthTag: string;
  },
  channelId: string,
  senderId: string,
  reply: string
) {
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
    `https://graph.facebook.com/${graphApiVersion}/${channelId}/messages`
  );
  url.searchParams.set("access_token", pageAccessToken);
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_type: "RESPONSE",
      recipient: { id: senderId },
      message: { text: reply },
    }),
  });
  if (!response.ok) {
    throw new Error(`Meta could not send the reply (${response.status})`);
  }
}
