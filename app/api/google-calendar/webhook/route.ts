import { NextRequest, NextResponse } from "next/server";
import { fetchAction } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { getConvexUrl } from "@/lib/convex-url";

export async function POST(request: NextRequest) {
  try {
    const secret = request.headers.get("X-Goog-Channel-Token") ?? "";
    const valid = await fetchAction(
      api.integrations.verifyGoogleWebhook,
      { secret },
      { url: getConvexUrl() }
    );
    if (!valid) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    return NextResponse.json({
      success: true,
      synced: false,
      note: "Notification verified; automatic two-way calendar sync is not enabled.",
    });
  } catch (error) {
    console.error("Google Calendar webhook error:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json(
    { error: "Method not allowed" },
    { status: 405, headers: { Allow: "POST" } }
  );
}
