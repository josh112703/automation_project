import { ConvexHttpClient } from "convex/browser";
import { NextRequest, NextResponse } from "next/server";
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

function redirectToSettings(request: NextRequest, result: string) {
  const response = NextResponse.redirect(
    new URL(`/settings?facebook=${encodeURIComponent(result)}`, request.url)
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
    return redirectToSettings(request, "error");
  }

  const providerError = request.nextUrl.searchParams.get("error");
  if (providerError) {
    return redirectToSettings(
      request,
      providerError === "access_denied" ? "cancelled" : "error"
    );
  }

  const code = request.nextUrl.searchParams.get("code");
  if (!code) {
    return redirectToSettings(request, "error");
  }

  try {
    const config = getFacebookOAuthConfig();
    const pages = await fetchFacebookPages(config, code);
    await subscribeMetaChannels(config, pages);
    const client = new ConvexHttpClient(getConvexUrl());
    await client.mutation(api.facebook.completeConnection, {
      state,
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
    });
    return redirectToSettings(request, "connected");
  } catch (error) {
    const result =
      error instanceof FacebookOAuthError ? error.result : "error";
    console.error(
      "Facebook Page connection failed:",
      error instanceof Error ? error.message : "Unknown connection error"
    );
    return redirectToSettings(request, result);
  }
}
