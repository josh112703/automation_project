"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, FileText, Settings, MessageSquare, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuthActions } from "@convex-dev/auth/react";
import { useRouter } from "next/navigation";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/templates", label: "Templates", icon: FileText },
  { href: "/simulator", label: "Simulator", icon: MessageSquare },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const { signOut } = useAuthActions();
  const user = useQuery(api.users.currentUser);

  const handleLogout = async () => {
    try {
      await signOut();
      router.replace("/login");
    } catch (error) {
      console.error("Sign out failed:", error);
      alert("Could not sign out. Please try again.");
    }
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-border/80 bg-card/95 shadow-[0_6px_18px_-16px_rgba(0,0,0,0.45)] backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16 gap-4">
          <Link href={user ? "/dashboard" : "/"} className="flex items-center gap-2.5 shrink-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background shadow-xs">
              <MessageSquare className="h-4 w-4" />
            </span>
            <span className="font-bold text-lg tracking-tight">AutoMessage</span>
          </Link>
          <div className="flex items-center gap-1 overflow-x-auto">
            {user ? (
              <>
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-2 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap",
                        isActive
                            ? "bg-primary text-primary-foreground shadow-xs"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-md text-sm font-medium transition-colors text-muted-foreground hover:bg-accent hover:text-accent-foreground whitespace-nowrap"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </>
            ) : pathname !== "/login" && pathname !== "/signup" ? (
              <Link
                href="/login"
                className="flex items-center space-x-2 px-4 py-2 rounded-md border border-border bg-background text-sm font-medium text-foreground shadow-xs transition-colors hover:bg-accent"
              >
                <span>Login</span>
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </nav>
  );
}
