import { NextRequest, NextResponse } from "next/server";
import { fetchAction } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { getConvexUrl } from "@/lib/convex-url";
import { isRecord } from "@/lib/utils";

export async function POST(request: NextRequest) {
  try {
    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (contentLength > 16_384) {
      return NextResponse.json({ error: "Request body is too large" }, { status: 413 });
    }
    const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) {
      return NextResponse.json({ error: "Bearer integration token required" }, { status: 401 });
    }

    let rawBody: string;
    try {
      rawBody = await request.text();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
    if (rawBody.length > 16_384) {
      return NextResponse.json({ error: "Request body is too large" }, { status: 413 });
    }
    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const sender =
      isRecord(body) && typeof body.sender === "string" ? body.sender.trim() : "";
    const content =
      isRecord(body) && typeof body.content === "string" ? body.content.trim() : "";
    const platform =
      isRecord(body) && typeof body.platform === "string" ? body.platform : "";

    if (!sender || !content || !platform) {
      return NextResponse.json(
        { error: "Missing required fields: sender, content, platform" },
        { status: 400 }
      );
    }
    if (sender.length > 200 || content.length > 8_000) {
      return NextResponse.json({ error: "Sender or message is too long" }, { status: 400 });
    }

    // Validate platform
    if (
      platform !== "web" &&
      platform !== "whatsapp" &&
      platform !== "messenger" &&
      platform !== "instagram"
    ) {
      return NextResponse.json(
        { error: "Invalid platform. Must be: web, whatsapp, messenger, or instagram" },
        { status: 400 }
      );
    }

    const convexUrl = getConvexUrl();
    const result = await fetchAction(
      api.integrations.receiveMessage,
      {
        token,
        sender,
        content,
        platform,
      },
      { url: convexUrl }
    );

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Webhook error:", error);
    if (error instanceof Error && error.message === "Invalid integration token") {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json(
    { message: "Webhook endpoint for messaging automation" },
    { status: 200 }
  );
}
