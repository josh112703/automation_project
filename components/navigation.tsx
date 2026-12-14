"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, FileText, Settings, MessageSquare, LogOut, Menu, User, X, ChevronDown } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { useFirebaseAuth } from "@/components/firebase-auth-provider";
import { ConfirmationDialog } from "@/components/confirmation-dialog";
import { BrandMark } from "@/components/brand-mark";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/templates", label: "Templates", icon: FileText },
  { href: "/simulator", label: "Simulator", icon: MessageSquare },
  { href: "/profile", label: "Profile", icon: User },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const { auth } = useFirebaseAuth();
  const { isAuthenticated } = useConvexAuth();
  const user = useQuery(api.users.currentUser, isAuthenticated ? {} : "skip");

  const handleLogout = async () => {
    setConfirmLogout(false);
    try {
      setMenuOpen(false);
      if (!auth) {
        throw new Error("Firebase authentication is unavailable.");
      }
      await signOut(auth);
      router.replace("/login");
    } catch (error) {
      console.error("Sign out failed:", error);
      alert("Could not sign out. Please try again.");
    }
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-border/50 bg-background/95 backdrop-blur-sm">
      <div className="mx-auto max-w-[1680px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center justify-between gap-4 sm:h-16">
          <Link href={user ? "/dashboard" : "/"} className="group flex shrink-0 items-center gap-3">
            <BrandMark className="h-8 w-8 text-primary transition-transform duration-200 group-hover:-rotate-3" />
            <span className="text-[15px] font-semibold tracking-[-0.025em]">AutoMessage</span>
          </Link>
          {user ? (
            <button
              type="button"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              aria-controls="primary-navigation"
              onClick={() => setMenuOpen((open) => !open)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-background shadow-xs sm:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          ) : null}
          <div
            id="primary-navigation"
            className={cn("items-center gap-5", user ? "hidden sm:flex" : "flex")}
          >
            {user ? (
              <>
                {navItems.map((item) => {
                  if (item.href === "/profile" || item.href === "/settings") {
                    return null;
                  }
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2 border-b-2 px-1 py-2.5 text-sm font-medium transition-colors whitespace-nowrap",
                        isActive
                          ? "border-primary text-foreground"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
                <div className="relative">
                  <button
                    type="button"
                    aria-label="Open account menu"
                    aria-expanded={accountMenuOpen}
                    aria-haspopup="menu"
                    onClick={() => setAccountMenuOpen((open) => !open)}
                    className="flex items-center gap-1.5 rounded-md px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <User className="h-5 w-5" />
                    <span className="max-w-36 truncate">{user.name || user.email || "Account"}</span>
                    <ChevronDown className="h-4 w-4" />
                  </button>
                  {accountMenuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 top-full z-50 mt-2 w-48 rounded-md border border-border bg-card p-1 shadow-lg"
                    >
                      <Link
                        href="/profile"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-3 rounded-sm px-3 py-2 text-sm text-foreground hover:bg-accent"
                      >
                        <User className="h-4 w-4" /> Profile
                      </Link>
                      <Link
                        href="/settings"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-3 rounded-sm px-3 py-2 text-sm text-foreground hover:bg-accent"
                      >
                        <Settings className="h-4 w-4" /> Settings
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          setConfirmLogout(true);
                        }}
                        className="flex w-full items-center gap-3 rounded-sm px-3 py-2 text-left text-sm text-foreground hover:bg-accent"
                      >
                        <LogOut className="h-4 w-4" /> Logout
                      </button>
                    </div>
                  )}
                </div>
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
        {menuOpen && user ? (
          <div className="grid gap-1 border-t border-border py-2 sm:hidden">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setConfirmLogout(true);
              }}
              className="flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        ) : null}
      </div>
      <ConfirmationDialog
        open={confirmLogout}
        title="Log out?"
        description="Are you sure you want to log out?"
        confirmLabel="Log out"
        onConfirm={handleLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </nav>
  );
}
