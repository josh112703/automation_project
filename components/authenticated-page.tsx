"use client";

import { useEffect, type ReactNode } from "react";
import { Authenticated, useConvexAuth } from "convex/react";
import { usePathname, useRouter } from "next/navigation";
import { PageLoading } from "@/components/page-status";

export function AuthenticatedPage({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [isAuthenticated, isLoading, pathname, router]);

  if (isLoading) {
    return <PageLoading label="Checking your sign-in..." />;
  }

  return <Authenticated>{children}</Authenticated>;
}
