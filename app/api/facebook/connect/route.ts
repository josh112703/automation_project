import { NextRequest, NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import {
  FacebookOAuthError,
  getFacebookOAuthConfig,
} from "@/lib/facebook-oauth";
import { getConvexUrl } from "@/lib/convex-url";

const stateCookieName = "facebook_oauth_state";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const accessToken = request.headers
    .get("authorization")
    ?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const state = isRecord(body) && typeof body.state === "string" ? body.state : "";
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(state)
  ) {
    return NextResponse.json({ error: "Invalid OAuth state" }, { status: 400 });
  }

  try {
    const convex = new ConvexHttpClient(getConvexUrl());
    convex.setAuth(accessToken);
    const attemptIsValid = await convex.query(
      api.facebook.validateConnectionAttempt,
      { state }
    );
    if (!attemptIsValid) {
      return NextResponse.json(
        { error: "Facebook connection attempt is invalid or expired" },
        { status: 403 }
      );
    }

    const config = getFacebookOAuthConfig();
    const authorizationUrl = new URL(
      `https://www.facebook.com/${config.graphApiVersion}/dialog/oauth`
    );
    authorizationUrl.search = new URLSearchParams({
      client_id: config.appId,
      redirect_uri: config.redirectUri,
      response_type: "code",
      state,
      scope:
        "pages_show_list,pages_messaging,pages_manage_metadata,instagram_basic,instagram_manage_messages",
    }).toString();

    const response = NextResponse.json({ url: authorizationUrl.toString() });
    response.cookies.set(stateCookieName, state, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 10 * 60,
    });
    return response;
  } catch (error) {
    const result =
      error instanceof FacebookOAuthError ? error.result : "setup_required";
    console.error(
      "Could not start Facebook Page connection:",
      error instanceof Error ? error.message : "Unknown configuration error"
    );
    return NextResponse.json({ error: result }, { status: 503 });
  }
}
