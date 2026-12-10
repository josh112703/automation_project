import { NextRequest } from "next/server";
import { api } from "@/convex/_generated/api";
import {
  FacebookOAuthError,
  getFacebookOAuthConfig,
} from "@/lib/facebook-oauth";
import { handleOAuthConnectPost } from "@/lib/oauth-connect-route";

export async function POST(request: NextRequest) {
  return handleOAuthConnectPost(request, {
    providerLabel: "Facebook",
    cookieName: "facebook_oauth_state",
    validateQuery: api.facebook.validateConnectionAttempt,
    buildAuthUrl: (state) => {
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
      return authorizationUrl.toString();
    },
    resolveErrorResult: (error) =>
      error instanceof FacebookOAuthError ? error.result : "setup_required",
  });
}
