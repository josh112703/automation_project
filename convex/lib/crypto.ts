"use node";

import { createDecipheriv } from "node:crypto";

export function decryptAes256GcmToken(
  encrypted: string,
  iv: string,
  authTag: string,
  base64Key: string | undefined,
  missingKeyMessage: string
): string {
  const key = base64Key ? Buffer.from(base64Key, "base64") : Buffer.alloc(0);
  if (key.length !== 32) {
    throw new Error(missingKeyMessage);
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(iv, "base64url")
  );
  decipher.setAuthTag(Buffer.from(authTag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(encrypted, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}
