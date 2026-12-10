import { ConvexHttpClient } from "convex/browser";
import { NextRequest, NextResponse } from "next/server";
import type { FunctionReference } from "convex/server";
import { getConvexUrl } from "@/lib/convex-url";
import { isRecord } from "@/lib/utils";

type ConnectRouteOptions = {
  providerLabel: string;
  cookieName: string;
  validateQuery: FunctionReference<"query", "public", { state: string }, boolean>;
  buildAuthUrl: (state: string) => string;
  resolveErrorResult: (error: unknown) => string;
};

export async function handleOAuthConnectPost(
  request: NextRequest,
  options: ConnectRouteOptions
) {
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
    const attemptIsValid = await convex.query(options.validateQuery, { state });
    if (!attemptIsValid) {
      return NextResponse.json(
        { error: `${options.providerLabel} connection attempt is invalid or expired` },
        { status: 403 }
      );
    }

    const authorizationUrl = options.buildAuthUrl(state);
    const response = NextResponse.json({ url: authorizationUrl });
    response.cookies.set(options.cookieName, state, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 10 * 60,
    });
    return response;
  } catch (error) {
    const result = options.resolveErrorResult(error);
    console.error(
      `Could not start ${options.providerLabel} connection:`,
      error instanceof Error ? error.message : "Unknown configuration error"
    );
    return NextResponse.json({ error: result }, { status: 503 });
  }
}
