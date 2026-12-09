"use client";

import { ConvexReactClient } from "convex/react";
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ReactNode, useEffect, useState } from "react";

export function ConvexClientProvider({ children }: { children: ReactNode }) {
  const [convex, setConvex] = useState<ConvexReactClient | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function discoverConvexUrl() {
      try {
        const response = await fetch("/api/convex-config", { cache: "no-store" });
        if (!response.ok) {
          throw new Error("Unable to discover the Convex backend URL");
        }

        const { url } = await response.json();
        if (typeof url !== "string" || !url) {
          if (!cancelled) {
            setConnectionError(
              "Run `npx convex dev` in the project directory, then restart the app."
            );
          }
          return;
        }

        if (!cancelled) {
          setConvex(new ConvexReactClient(url));
        }
      } catch (error) {
        console.error("Convex discovery failed:", error);
        if (!cancelled) {
          setConnectionError(
            "Could not discover the backend. Check that the app server is running, then refresh."
          );
        }
      }
    }

    void discoverConvexUrl();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!convex) {
    if (connectionError) {
      return (
        <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-4 p-6">
          <h1 className="text-2xl font-bold">Backend setup required</h1>
          <p>
            This app needs a Convex deployment before sign-in or account
            creation can work.
          </p>
          <p>{connectionError}</p>
        </main>
      );
    }

    return (
      <div className="flex min-h-screen items-center justify-center">
        Connecting to backend...
      </div>
    );
  }

  return <ConvexAuthProvider client={convex}>{children}</ConvexAuthProvider>;
}
