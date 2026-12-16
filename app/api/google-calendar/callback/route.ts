import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import { fetchAction } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import {
  createGoogleOAuthClient,
  encryptGoogleRefreshToken,
  GoogleOAuthError,
  getGoogleOAuthConfig,
} from "@/lib/google-oauth";
import { getConvexUrl } from "@/lib/convex-url";

const stateCookieName = "google_calendar_oauth_state";

function redirectToCompletion(request: NextRequest, result: string) {
  const response = NextResponse.redirect(
    new URL(
      `/oauth-complete?provider=googleCalendar&result=${encodeURIComponent(result)}`,
      request.url
    )
  );
  response.cookies.set(stateCookieName, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function GET(request: NextRequest) {
  const state = request.nextUrl.searchParams.get("state");
  const storedState = request.cookies.get(stateCookieName)?.value;
  if (!state || !storedState || state !== storedState) {
    return redirectToCompletion(request, "error");
  }

  if (request.nextUrl.searchParams.has("error")) {
    return redirectToCompletion(request, "cancelled");
  }
  const code = request.nextUrl.searchParams.get("code");
  if (!code) {
    return redirectToCompletion(request, "error");
  }

  try {
    const config = getGoogleOAuthConfig();
    const oauth = createGoogleOAuthClient(config);
    const { tokens } = await oauth.getToken(code);
    if (!tokens.access_token) {
      throw new GoogleOAuthError("Google did not return an access token.");
    }
    oauth.setCredentials(tokens);
    const profile = await google.oauth2({ version: "v2", auth: oauth }).userinfo.get();
    const calendarList = await google
      .calendar({ version: "v3", auth: oauth })
      .calendarList.get({ calendarId: "primary" });
    const email = profile.data.email;
    const timeZone = calendarList.data.timeZone;
    if (!email) {
      throw new GoogleOAuthError("Google did not return the account email.");
    }
    if (!timeZone) {
      throw new GoogleOAuthError("Google did not return the calendar time zone.");
    }

    const refreshToken = tokens.refresh_token
      ? encryptGoogleRefreshToken(tokens.refresh_token)
      : undefined;
    await fetchAction(api.oauthCompletions.completeGoogleCalendarConnection, {
      state,
      cookieState: storedState,
      email,
      timeZone,
      refreshToken,
    }, { url: getConvexUrl() });
    return redirectToCompletion(request, "connected");
  } catch (error) {
    const result =
      error instanceof GoogleOAuthError ? error.result : "error";
    console.error(
      "Google Calendar connection failed:",
      error instanceof Error ? error.message : "Unknown connection error"
    );
    return redirectToCompletion(request, result);
  }
}
