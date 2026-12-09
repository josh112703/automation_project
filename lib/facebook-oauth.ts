import {
  createCipheriv,
  randomBytes,
} from "node:crypto";

export type FacebookOAuthConfig = {
  appId: string;
  appSecret: string;
  redirectUri: string;
  graphApiVersion: string;
};

export type FacebookPage = {
  pageId: string;
  pageName: string;
  accessToken: string;
  instagramAccountId?: string;
  instagramUsername?: string;
};

export class FacebookOAuthError extends Error {
  constructor(
    message: string,
    readonly result: "setup_required" | "no_pages" | "error" = "error"
  ) {
    super(message);
    this.name = "FacebookOAuthError";
  }
}

export function getFacebookOAuthConfig(): FacebookOAuthConfig {
  const { META_APP_ID, META_APP_SECRET, META_REDIRECT_URI, META_GRAPH_API_VERSION } =
    process.env;
  if (!META_APP_ID || !META_APP_SECRET || !META_REDIRECT_URI || !META_GRAPH_API_VERSION) {
    throw new FacebookOAuthError(
      "Meta OAuth is not fully configured on the server.",
      "setup_required"
    );
  }
  if (!/^v\d+\.\d+$/.test(META_GRAPH_API_VERSION)) {
    throw new FacebookOAuthError("META_GRAPH_API_VERSION must look like vNN.NN.");
  }

  let redirectUrl: URL;
  try {
    redirectUrl = new URL(META_REDIRECT_URI);
  } catch {
    throw new FacebookOAuthError("META_REDIRECT_URI must be an absolute URL.");
  }
  if (
    process.env.NODE_ENV === "production" &&
    redirectUrl.protocol !== "https:"
  ) {
    throw new FacebookOAuthError(
      "The production Meta OAuth redirect URI must use HTTPS."
    );
  }

  return {
    appId: META_APP_ID,
    appSecret: META_APP_SECRET,
    redirectUri: redirectUrl.toString(),
    graphApiVersion: META_GRAPH_API_VERSION,
  };
}

export function encryptFacebookAccessToken(accessToken: string) {
  const configuredKey = process.env.META_TOKEN_ENCRYPTION_KEY;
  if (!configuredKey) {
    throw new FacebookOAuthError(
      "META_TOKEN_ENCRYPTION_KEY is not configured.",
      "setup_required"
    );
  }
  const key = Buffer.from(configuredKey, "base64");
  if (key.length !== 32) {
    throw new FacebookOAuthError(
      "META_TOKEN_ENCRYPTION_KEY must be a base64-encoded 32-byte key.",
      "setup_required"
    );
  }

  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(accessToken, "utf8"),
    cipher.final(),
  ]);
  return {
    encryptedAccessToken: encrypted.toString("base64url"),
    accessTokenIv: iv.toString("base64url"),
    accessTokenAuthTag: cipher.getAuthTag().toString("base64url"),
  };
}

async function graphGet(url: URL): Promise<unknown> {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new FacebookOAuthError(
      `Meta Graph API request failed with status ${response.status}.`
    );
  }
  return await response.json();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function exchangeForUserAccessToken(
  config: FacebookOAuthConfig,
  code: string
): Promise<string> {
  const url = new URL(
    `https://graph.facebook.com/${config.graphApiVersion}/oauth/access_token`
  );
  url.search = new URLSearchParams({
    client_id: config.appId,
    client_secret: config.appSecret,
    redirect_uri: config.redirectUri,
    code,
  }).toString();
  const result = await graphGet(url);
  if (!isRecord(result) || typeof result.access_token !== "string") {
    throw new FacebookOAuthError("Meta did not return an access token.");
  }
  return result.access_token;
}

async function exchangeForLongLivedToken(
  config: FacebookOAuthConfig,
  shortLivedToken: string
): Promise<string> {
  const url = new URL(
    `https://graph.facebook.com/${config.graphApiVersion}/oauth/access_token`
  );
  url.search = new URLSearchParams({
    grant_type: "fb_exchange_token",
    client_id: config.appId,
    client_secret: config.appSecret,
    fb_exchange_token: shortLivedToken,
  }).toString();
  const result = await graphGet(url);
  if (!isRecord(result) || typeof result.access_token !== "string") {
    throw new FacebookOAuthError("Meta did not return a long-lived access token.");
  }
  return result.access_token;
}

export async function fetchFacebookPages(
  config: FacebookOAuthConfig,
  code: string
): Promise<FacebookPage[]> {
  const shortLivedToken = await exchangeForUserAccessToken(config, code);
  const userAccessToken = await exchangeForLongLivedToken(config, shortLivedToken);
  const pages: FacebookPage[] = [];
  let after: string | undefined;
  const seenCursors = new Set<string>();

  for (let pageNumber = 0; pageNumber < 10; pageNumber++) {
    const url = new URL(
      `https://graph.facebook.com/${config.graphApiVersion}/me/accounts`
    );
    url.search = new URLSearchParams({
      fields: "id,name,access_token,instagram_business_account{id,username}",
      limit: "100",
      access_token: userAccessToken,
      ...(after ? { after } : {}),
    }).toString();
    const result = await graphGet(url);
    if (!isRecord(result) || !Array.isArray(result.data)) {
      throw new FacebookOAuthError("Meta returned an invalid Page list.");
    }

    for (const item of result.data) {
      if (pages.length >= 100) {
        break;
      }
      if (
        isRecord(item) &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        typeof item.access_token === "string"
      ) {
        const instagramAccount = isRecord(item.instagram_business_account)
          ? item.instagram_business_account
          : undefined;
        pages.push({
          pageId: item.id,
          pageName: item.name,
          accessToken: item.access_token,
          ...(instagramAccount && typeof instagramAccount.id === "string"
            ? {
                instagramAccountId: instagramAccount.id,
                ...(typeof instagramAccount.username === "string"
                  ? { instagramUsername: instagramAccount.username }
                  : {}),
              }
            : {}),
        });
      }
    }

    const paging = isRecord(result.paging) ? result.paging : undefined;
    const cursors = paging && isRecord(paging.cursors) ? paging.cursors : undefined;
    const nextCursor =
      cursors && typeof cursors.after === "string" ? cursors.after : undefined;
    if (pages.length >= 100 || !nextCursor || seenCursors.has(nextCursor)) {
      break;
    }
    seenCursors.add(nextCursor);
    after = nextCursor;
  }

  if (pages.length === 0) {
    throw new FacebookOAuthError(
      "No Facebook Pages were available for this account.",
      "no_pages"
    );
  }
  return pages;
}

export async function subscribeMetaChannels(
  config: FacebookOAuthConfig,
  pages: FacebookPage[]
) {
  for (const page of pages) {
    const subscriptions = [
      { id: page.pageId, fields: "messages,messaging_postbacks" },
      ...(page.instagramAccountId
        ? [{ id: page.instagramAccountId, fields: "messages" }]
        : []),
    ];
    for (const subscription of subscriptions) {
      const url = new URL(
        `https://graph.facebook.com/${config.graphApiVersion}/${subscription.id}/subscribed_apps`
      );
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          access_token: page.accessToken,
          subscribed_fields: subscription.fields,
        }),
        cache: "no-store",
      });
      if (!response.ok) {
        throw new FacebookOAuthError(
          `Meta webhook subscription failed with status ${response.status}.`
        );
      }
      const result: unknown = await response.json();
      if (!isRecord(result) || result.success !== true) {
        throw new FacebookOAuthError("Meta did not confirm the webhook subscription.");
      }
    }
  }
}
