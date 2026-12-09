import { createCipheriv, randomBytes } from "node:crypto";
import { google } from "googleapis";

export type GoogleOAuthConfig = {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
};

export class GoogleOAuthError extends Error {
  constructor(
    message: string,
    readonly result: "setup_required" | "error" = "error"
  ) {
    super(message);
    this.name = "GoogleOAuthError";
  }
}

export function getGoogleOAuthConfig(): GoogleOAuthConfig {
  const { GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET, GOOGLE_OAUTH_REDIRECT_URI } =
    process.env;
  if (
    !GOOGLE_OAUTH_CLIENT_ID ||
    !GOOGLE_OAUTH_CLIENT_SECRET ||
    !GOOGLE_OAUTH_REDIRECT_URI ||
    !process.env.GOOGLE_TOKEN_ENCRYPTION_KEY
  ) {
    throw new GoogleOAuthError(
      "Google Calendar OAuth is not fully configured on the server.",
      "setup_required"
    );
  }

  let redirectUrl: URL;
  try {
    redirectUrl = new URL(GOOGLE_OAUTH_REDIRECT_URI);
  } catch {
    throw new GoogleOAuthError(
      "GOOGLE_OAUTH_REDIRECT_URI must be an absolute URL.",
      "setup_required"
    );
  }
  if (process.env.NODE_ENV === "production" && redirectUrl.protocol !== "https:") {
    throw new GoogleOAuthError(
      "The production Google OAuth redirect URI must use HTTPS.",
      "setup_required"
    );
  }

  return {
    clientId: GOOGLE_OAUTH_CLIENT_ID,
    clientSecret: GOOGLE_OAUTH_CLIENT_SECRET,
    redirectUri: redirectUrl.toString(),
  };
}

export function createGoogleOAuthClient(config: GoogleOAuthConfig) {
  return new google.auth.OAuth2(
    config.clientId,
    config.clientSecret,
    config.redirectUri
  );
}

export function encryptGoogleRefreshToken(refreshToken: string) {
  const configuredKey = process.env.GOOGLE_TOKEN_ENCRYPTION_KEY;
  const key = configuredKey ? Buffer.from(configuredKey, "base64") : Buffer.alloc(0);
  if (key.length !== 32) {
    throw new GoogleOAuthError(
      "GOOGLE_TOKEN_ENCRYPTION_KEY must be a base64-encoded 32-byte key.",
      "setup_required"
    );
  }

  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(refreshToken, "utf8"),
    cipher.final(),
  ]);
  return {
    encryptedRefreshToken: encrypted.toString("base64url"),
    refreshTokenIv: iv.toString("base64url"),
    refreshTokenAuthTag: cipher.getAuthTag().toString("base64url"),
  };
}
