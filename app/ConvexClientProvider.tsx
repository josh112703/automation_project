"use client";

import { ConvexReactClient } from "convex/react";
import { ReactNode, useEffect, useState } from "react";
import { PageError, PageLoading } from "@/components/page-status";
import {
  FirebaseConvexProvider,
  useFirebaseAuth,
} from "@/components/firebase-auth-provider";
import {
  canViewAdminDiagnostics,
  getDiagnosticMessage,
  getDiagnosticTitle,
} from "@/lib/admin-diagnostics";

export function ConvexClientProvider({ children }: { children: ReactNode }) {
  const { user } = useFirebaseAuth();
  const canViewDiagnostics = canViewAdminDiagnostics(user);
  const [convex, setConvex] = useState<ConvexReactClient | null>(() => {
    const url = process.env.NEXT_PUBLIC_CONVEX_URL;
    return url ? new ConvexReactClient(url) : null;
  });
  const [connectionError, setConnectionError] = useState<string | null>(null);

  useEffect(() => {
    if (convex) return;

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
  }, [convex]);

  if (!convex) {
    if (connectionError) {
      return (
        <PageError
          title={getDiagnosticTitle("Backend setup required", user)}
          description={getDiagnosticMessage(
            canViewDiagnostics
              ? `This app needs a Convex deployment before sign-in or account creation can work. ${connectionError}`
              : connectionError,
            user
          )}
        />
      );
    }

    return <PageLoading label="Connecting to backend..." />;
  }

  return <FirebaseConvexProvider client={convex}>{children}</FirebaseConvexProvider>;
}
