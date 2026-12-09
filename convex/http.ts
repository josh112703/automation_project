import { httpRouter } from "convex/server";
import { env, httpAction } from "./_generated/server";
import { auth } from "./auth";
import { internal } from "./_generated/api";

const http = httpRouter();

auth.addHttpRoutes(http);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function toHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function verifyMetaSignature(
  body: string,
  signature: string | null,
  appSecret: string
) {
  if (!signature?.startsWith("sha256=")) {
    return false;
  }
  const provided = signature.slice("sha256=".length);
  if (!/^[0-9a-f]{64}$/i.test(provided)) {
    return false;
  }
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(appSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const digest = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body))
  );
  const expected = toHex(digest);
  let difference = 0;
  for (let index = 0; index < expected.length; index++) {
    difference |= expected.charCodeAt(index) ^ provided.toLowerCase().charCodeAt(index);
  }
  return difference === 0;
}

const metaWebhook = httpAction(async (ctx, request) => {
  if (request.method === "GET") {
    const url = new URL(request.url);
    const verifyToken = env.META_WEBHOOK_VERIFY_TOKEN;
    const challenge = url.searchParams.get("hub.challenge");
    if (
      !verifyToken ||
      url.searchParams.get("hub.mode") !== "subscribe" ||
      url.searchParams.get("hub.verify_token") !== verifyToken ||
      !challenge
    ) {
      return new Response("Forbidden", { status: 403 });
    }
    return new Response(challenge, { status: 200 });
  }

  const appSecret = env.META_APP_SECRET;
  const body = await request.text();
  if (
    !appSecret ||
    !(await verifyMetaSignature(
      body,
      request.headers.get("x-hub-signature-256"),
      appSecret
    ))
  ) {
    return new Response("Invalid webhook signature", { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return new Response("Invalid JSON body", { status: 400 });
  }
  if (!isRecord(payload) || !Array.isArray(payload.entry)) {
    return new Response("Invalid Meta webhook payload", { status: 400 });
  }

  const platform =
    payload.object === "instagram"
      ? "instagram"
      : payload.object === "page"
        ? "messenger"
        : null;
  if (!platform) {
    return new Response("EVENT_RECEIVED", { status: 200 });
  }

  for (const entry of payload.entry) {
    if (
      !isRecord(entry) ||
      typeof entry.id !== "string" ||
      !Array.isArray(entry.messaging)
    ) {
      continue;
    }
    for (const item of entry.messaging) {
      if (!isRecord(item) || !isRecord(item.message) || item.message.is_echo === true) {
        continue;
      }
      const sender = isRecord(item.sender) ? item.sender : null;
      if (
        !sender ||
        typeof sender.id !== "string" ||
        typeof item.message.text !== "string"
      ) {
        continue;
      }
      const messageId =
        typeof item.message.mid === "string" ? item.message.mid : null;
      if (!messageId) {
        continue;
      }

      await ctx.runAction(internal.metaWebhook.receiveMessage, {
        channelId: entry.id,
        senderId: sender.id,
        content: item.message.text,
        eventKey: `${platform}:${messageId}`,
        platform,
      });
    }
  }

  return new Response("EVENT_RECEIVED", { status: 200 });
});

http.route({
  path: "/meta/webhook",
  method: "GET",
  handler: metaWebhook,
});
http.route({
  path: "/meta/webhook",
  method: "POST",
  handler: metaWebhook,
});

export default http;
