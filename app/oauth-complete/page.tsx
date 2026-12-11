"use client";

import { use, useEffect } from "react";

export default function OAuthCompletePage({
  searchParams,
}: {
  searchParams: Promise<{ provider?: string; result?: string }>;
}) {
  return <OAuthCompletion searchParams={searchParams} />;
}

function OAuthCompletion({
  searchParams,
}: {
  searchParams: Promise<{ provider?: string; result?: string }>;
}) {
  const values = use(searchParams);
  const provider = values.provider === "facebook" ? "facebook" : "googleCalendar";
  const result = values.result ?? "error";

  useEffect(() => {
    if (window.opener) {
      window.opener.postMessage(
        { type: "oauth-complete", provider, result },
        window.location.origin
      );
      window.setTimeout(() => window.close(), 300);
    }
  }, [provider, result]);

  return (
    <main className="mx-auto max-w-md px-6 py-16 text-center">
      <h1 className="text-xl font-semibold">Connection complete</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        This window will close automatically. You can close it if it stays open.
      </p>
    </main>
  );
}
