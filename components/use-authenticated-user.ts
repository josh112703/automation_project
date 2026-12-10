"use client";

import { useEffect } from "react";
import { useConvexAuth, useQuery } from "convex/react";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/convex/_generated/api";
import { useFirebaseAuth } from "@/components/firebase-auth-provider";

export function useAuthenticatedUser() {
  const router = useRouter();
  const pathname = usePathname();
  const { isLoading: convexAuthLoading, isAuthenticated: convexAuthenticated } =
    useConvexAuth();
  const { user: firebaseUser, isLoading: firebaseAuthLoading } =
    useFirebaseAuth();
  const isAuthenticated =
    convexAuthenticated &&
    Boolean(firebaseUser && (!firebaseUser.email || firebaseUser.emailVerified));
  const authLoading = firebaseAuthLoading || convexAuthLoading;
  const user = useQuery(api.users.currentUser, isAuthenticated ? {} : "skip");

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [authLoading, isAuthenticated, pathname, router]);

  return {
    user,
    isAuthenticated,
    isLoading: authLoading || (isAuthenticated && user === undefined),
  };
}
