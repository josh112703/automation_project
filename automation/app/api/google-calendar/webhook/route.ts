import { NextRequest, NextResponse } from "next/server";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import { api } from "../../../../convex/_generated/api";

// Verify webhook signature (simplified - in production, use proper HMAC verification)
function verifyWebhookSignature(request: NextRequest, secret: string): boolean {
  // In production, verify the X-Goog-Channel-Token header against your secret
  const channelToken = request.headers.get("X-Goog-Channel-Token");
  return channelToken === secret;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Get settings to verify webhook secret
    const settings = await fetchQuery(api.settings.get);
    if (!settings?.googleWebhookSecret) {
      return NextResponse.json({ error: "Webhook not configured" }, { status: 400 });
    }

    // Verify webhook signature
    if (!verifyWebhookSignature(request, settings.googleWebhookSecret)) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    // Handle Google Calendar webhook notification
    // The webhook contains information about changed events
    const { headers } = body;
    
    // Get the sync token from headers to fetch changes
    const syncToken = headers?.["X-Goog-Channel-Token"];
    
    if (syncToken) {
      // Fetch changes from Google Calendar
      // This would require calling the Google Calendar API to get the actual changes
      // For now, we'll acknowledge the webhook
      console.log("Google Calendar webhook received:", body);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Google Calendar webhook error:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}

// Handle webhook verification (GET request from Google)
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const challenge = searchParams.get("challenge");
  
  if (challenge) {
    // Return the challenge to verify the webhook
    return NextResponse.json({ challenge });
  }
  
  return NextResponse.json({ error: "Missing challenge parameter" }, { status: 400 });
}
