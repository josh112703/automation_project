import { NextRequest, NextResponse } from "next/server";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import { api } from "../../../convex/_generated/api";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate webhook payload
    const { sender, content, platform } = body;
    
    if (!sender || !content || !platform) {
      return NextResponse.json(
        { error: "Missing required fields: sender, content, platform" },
        { status: 400 }
      );
    }

    // Validate platform
    if (!["web", "whatsapp", "messenger"].includes(platform)) {
      return NextResponse.json(
        { error: "Invalid platform. Must be: web, whatsapp, or messenger" },
        { status: 400 }
      );
    }

    // Store message in Convex
    const messageId = await fetchMutation(api.messages.send, {
      sender,
      content,
      direction: "incoming",
      platform,
    });

    // Trigger AI processing
    await fetchMutation(api.aiAction.processMessage, {
      sender,
      content,
      platform,
    });

    return NextResponse.json(
      { success: true, messageId },
      { status: 200 }
    );
  } catch (error) {
    console.error("Webhook error:", error);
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
