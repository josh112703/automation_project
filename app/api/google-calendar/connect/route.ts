import { NextRequest } from "next/server";
import { api } from "@/convex/_generated/api";
import {
  GoogleOAuthError,
  createGoogleOAuthClient,
  getGoogleOAuthConfig,
} from "@/lib/google-oauth";
import { handleOAuthConnectPost } from "@/lib/oauth-connect-route";

export async function POST(request: NextRequest) {
  return handleOAuthConnectPost(request, {
    providerLabel: "Google Calendar",
    cookieName: "google_calendar_oauth_state",
    validateQuery: api.googleCalendarAuth.validateConnectionAttempt,
    buildAuthUrl: (state) => {
      const config = getGoogleOAuthConfig();
      const oauth = createGoogleOAuthClient(config);
      return oauth.generateAuthUrl({
        access_type: "offline",
        include_granted_scopes: true,
        prompt: "consent",
        scope: [
          "openid",
          "email",
          "https://www.googleapis.com/auth/calendar.events.owned",
          "https://www.googleapis.com/auth/calendar.events.freebusy",
          "https://www.googleapis.com/auth/calendar.calendarlist.readonly",
        ],
        state,
      });
    },
    resolveErrorResult: (error) =>
      error instanceof GoogleOAuthError ? error.result : "setup_required",
  });
}
