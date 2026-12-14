"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  ConvexProviderWithAuth,
  useConvexAuth,
  useMutation,
  type ConvexReactClient,
} from "convex/react";
import { usePathname } from "next/navigation";
import {
  onIdTokenChanged,
  type Auth,
  type User,
} from "firebase/auth";
import { api } from "@/convex/_generated/api";
import { firebaseConfigError, initializeFirebaseAuth } from "@/lib/firebase";
import {
  getDiagnosticMessage,
  getDiagnosticTitle,
} from "@/lib/admin-diagnostics";
import { PageError, PageLoading } from "@/components/page-status";

type FirebaseAuthContextValue = {
  auth: Auth | null;
  user: User | null;
  isLoading: boolean;
  configurationError: string | null;
  stateError: string | null;
};

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | null>(null);

export function FirebaseAuthStateProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [auth, setAuth] = useState<Auth | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(!firebaseConfigError);
  const [stateError, setStateError] = useState<string | null>(null);

  useEffect(() => {
    if (firebaseConfigError) {
      return;
    }

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    void Promise.resolve()
      .then(() => {
        const initializedAuth = initializeFirebaseAuth();
        if (!initializedAuth) {
          throw new Error(
            firebaseConfigError ??
              "Firebase authentication could not initialize."
          );
        }
        if (cancelled) {
          return;
        }
        setAuth(initializedAuth);
        unsubscribe = onIdTokenChanged(
          initializedAuth,
          (nextUser) => {
            setUser(nextUser);
            setIsLoading(false);
            setStateError(null);
          },
          (error) => {
            console.error("Firebase authentication state failed:", error);
            setStateError(
              "Firebase could not load your sign-in state. Refresh and try again."
            );
            setIsLoading(false);
          }
        );
      })
      .catch((error: unknown) => {
        console.error("Firebase authentication could not initialize:", error);
        if (!cancelled) {
          setStateError(
            "Firebase authentication could not initialize. Check the Firebase web app configuration."
          );
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  return (
    <FirebaseAuthContext.Provider
      value={{
        auth,
        user,
        isLoading,
        configurationError: firebaseConfigError,
        stateError,
      }}
    >
      {children}
    </FirebaseAuthContext.Provider>
  );
}

export function useFirebaseAuth() {
  const context = useContext(FirebaseAuthContext);
  if (!context) {
    throw new Error("useFirebaseAuth must be used within FirebaseConvexProvider");
  }
  return context;
}

function useFirebaseConvexAuth() {
  const { user, isLoading } = useFirebaseAuth();
  const isAuthenticated = Boolean(user && (!user.email || user.emailVerified));
  const fetchAccessToken = useCallback(
    async ({ forceRefreshToken }: { forceRefreshToken: boolean }) => {
      if (!user || !isAuthenticated) {
        return null;
      }
      return await user.getIdToken(forceRefreshToken);
    },
    [isAuthenticated, user]
  );

  return { isLoading, isAuthenticated, fetchAccessToken };
}

function FirebaseUserBootstrap({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const requiresAccount = [
    "/dashboard",
    "/profile",
    "/settings",
    "/simulator",
    "/templates",
  ].includes(pathname);
  const { user, isLoading: firebaseLoading, stateError } = useFirebaseAuth();
  const { isAuthenticated, isLoading: convexLoading } = useConvexAuth();
  const ensureFirebaseUser = useMutation(api.users.ensureFirebaseUser);
  const [setupState, setSetupState] = useState<{
    uid: string;
    status: "loading" | "ready" | "error";
    message?: string;
  } | null>(null);
  const uid = user?.uid;
  const email = user?.email;
  const emailVerified = user?.emailVerified;

  useEffect(() => {
    if (!uid || (email && !emailVerified) || convexLoading || !isAuthenticated) {
      return;
    }

    let cancelled = false;
    void ensureFirebaseUser({})
      .then(() => {
        if (!cancelled) {
          setSetupState({ uid, status: "ready" });
        }
      })
      .catch((error: unknown) => {
        console.error("Could not initialize the Firebase user profile:", error);
        if (!cancelled) {
          setSetupState({
            uid,
            status: "error",
            message:
              error instanceof Error
                ? error.message
                : "Could not initialize your account. Refresh and try again.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    convexLoading,
    email,
    emailVerified,
    ensureFirebaseUser,
    isAuthenticated,
    uid,
  ]);

  if (firebaseLoading) {
    return requiresAccount ? (
      <PageLoading label="Checking your sign-in..." />
    ) : (
      <>{children}</>
    );
  }

  if (stateError) {
    return requiresAccount ? (
      <PageError
        title={getDiagnosticTitle("Authentication unavailable", user)}
        description={getDiagnosticMessage(stateError, user)}
      />
    ) : (
      <>{children}</>
    );
  }

  if (user && email && !emailVerified) {
    return <>{children}</>;
  }

  if (!user) {
    return <>{children}</>;
  }

  if (convexLoading) {
    return requiresAccount ? (
      <PageLoading label="Connecting your account..." />
    ) : (
      <>{children}</>
    );
  }

  if (!isAuthenticated) {
    return requiresAccount ? (
      <PageError
        title={getDiagnosticTitle("Firebase connection required", user)}
        description={getDiagnosticMessage(
          "Convex could not validate your Firebase sign-in. Check that FIREBASE_PROJECT_ID matches the Firebase project configured for this deployment.",
          user
        )}
      />
    ) : (
      <>{children}</>
    );
  }

  if (!setupState || setupState.uid !== user.uid || setupState.status === "loading") {
    return requiresAccount ? (
      <PageLoading label="Preparing your account..." />
    ) : (
      <>{children}</>
    );
  }

  if (setupState.status === "error") {
    return requiresAccount ? (
      <PageError
        title={getDiagnosticTitle("Account setup failed", user)}
        description={getDiagnosticMessage(
          setupState.message ?? "Could not initialize your account.",
          user
        )}
      />
    ) : (
      <>{children}</>
    );
  }

  return <>{children}</>;
}

export function FirebaseConvexProvider({
  client,
  children,
}: {
  client: ConvexReactClient;
  children: ReactNode;
}) {
  return (
    <ConvexProviderWithAuth client={client} useAuth={useFirebaseConvexAuth}>
      <FirebaseUserBootstrap>{children}</FirebaseUserBootstrap>
    </ConvexProviderWithAuth>
  );
}
