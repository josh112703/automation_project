"use client";

import { ConvexReactClient } from "convex/react";
import { ReactNode, useEffect, useState } from "react";
import { PageError, PageLoading } from "@/components/page-status";
import { FirebaseConvexProvider } from "@/components/firebase-auth-provider";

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
        <PageError
          title="Backend setup required"
          description={
            <>
              This app needs a Convex deployment before sign-in or account creation can work.
              <span className="mt-2 block">{connectionError}</span>
            </>
          }
        />
      );
    }

    return <PageLoading label="Connecting to backend..." />;
  }

  return <FirebaseConvexProvider client={convex}>{children}</FirebaseConvexProvider>;
}
