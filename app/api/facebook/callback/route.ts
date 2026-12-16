import { NextRequest, NextResponse } from "next/server";
import { fetchAction } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import {
  encryptFacebookAccessToken,
  FacebookOAuthError,
  fetchFacebookPages,
  getFacebookOAuthConfig,
  subscribeMetaChannels,
} from "@/lib/facebook-oauth";
import { getConvexUrl } from "@/lib/convex-url";

const stateCookieName = "facebook_oauth_state";

function redirectToCompletion(request: NextRequest, result: string) {
  const response = NextResponse.redirect(
    new URL(
      `/oauth-complete?provider=facebook&result=${encodeURIComponent(result)}`,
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

  const providerError = request.nextUrl.searchParams.get("error");
  if (providerError) {
    return redirectToCompletion(
      request,
      providerError === "access_denied" ? "cancelled" : "error"
    );
  }

  const code = request.nextUrl.searchParams.get("code");
  if (!code) {
    return redirectToCompletion(request, "error");
  }

  try {
    const config = getFacebookOAuthConfig();
    const pages = await fetchFacebookPages(config, code);
    await subscribeMetaChannels(config, pages);
    await fetchAction(api.oauthCompletions.completeFacebookConnection, {
      state,
      cookieState: storedState,
      pages: pages.map(
        ({ pageId, pageName, accessToken, instagramAccountId, instagramUsername }) => ({
          pageId,
          pageName,
          ...(instagramAccountId
            ? {
                instagramAccountId,
                ...(instagramUsername ? { instagramUsername } : {}),
              }
            : {}),
          ...encryptFacebookAccessToken(accessToken),
        })
      ),
    }, { url: getConvexUrl() });
    return redirectToCompletion(request, "connected");
  } catch (error) {
    const result =
      error instanceof FacebookOAuthError ? error.result : "error";
    console.error(
      "Facebook Page connection failed:",
      error instanceof Error ? error.message : "Unknown connection error"
    );
    return redirectToCompletion(request, result);
  }
}
