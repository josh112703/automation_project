"use client";

import { useEffect, useState } from "react";
import { useAuthActions, useConvexAuth } from "@convex-dev/auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AuthFormProps = {
  mode: "signIn" | "signUp";
};

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const { signIn } = useAuthActions();
  const { isAuthenticated, isLoading: authLoading } = useConvexAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [notice, setNotice] = useState("");
  const isSignUp = mode === "signUp";

  useEffect(() => {
    if (isAuthenticated) {
      const next = new URLSearchParams(window.location.search).get("next");
      const destination =
        next && next.startsWith("/") && !next.startsWith("//")
          ? next
          : "/dashboard";
      router.replace(destination);
    }
  }, [isAuthenticated, router]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setIsSubmitting(true);

    try {
      if (verificationPending) {
        await signIn("password", {
          email: email.trim().toLowerCase(),
          code: verificationCode.trim(),
          flow: "email-verification",
        });
      } else {
        const result = await signIn("password", {
          email: email.trim().toLowerCase(),
          password,
          flow: mode,
          ...(isSignUp ? { name: name.trim() } : {}),
        });
        if (!result.signingIn) {
          setVerificationPending(true);
          setNotice("Check your email for a verification code, then enter it here.");
        }
      }
    } catch (authError) {
      console.error("Authentication failed:", authError);
      setError(
        authError instanceof Error
          ? authError.message
          : "Authentication failed. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOAuthSignIn = async (provider: "google" | "facebook") => {
    setError("");
    setIsSubmitting(true);
    const next = new URLSearchParams(window.location.search).get("next");
    const redirectTo =
      next && next.startsWith("/") && !next.startsWith("//")
        ? next
        : "/dashboard";

    try {
      await signIn(provider, { redirectTo });
    } catch (authError) {
      console.error(`${provider} authentication failed:`, authError);
      setError(
        authError instanceof Error
          ? authError.message
          : `${provider === "google" ? "Google" : "Facebook"} sign-in failed. Please try again.`
      );
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-muted p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary text-primary-foreground rounded-2xl shadow-lg mb-4">
            <MessageSquare className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">AutoMessage</h1>
          <p className="text-muted-foreground mt-2">Automated messaging &amp; scheduling</p>
        </div>

        <Card className="shadow-xl border border-border bg-card">
          <CardHeader className="space-y-1 pb-6">
            <CardTitle className="text-2xl font-bold text-center text-card-foreground">
              {isSignUp ? "Create your account" : "Welcome back"}
            </CardTitle>
            <p className="text-sm text-muted-foreground text-center">
              {isSignUp
                ? "Create an account to get started."
                : "Sign in to access your account."}
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              {!verificationPending && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full h-11"
                    onClick={() => handleOAuthSignIn("google")}
                    disabled={isSubmitting || authLoading}
                  >
                    Continue with Google
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full h-11"
                    onClick={() => handleOAuthSignIn("facebook")}
                    disabled={isSubmitting || authLoading}
                  >
                    Continue with Facebook
                  </Button>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="h-px flex-1 bg-border" />
                    <span>or continue with email</span>
                    <span className="h-px flex-1 bg-border" />
                  </div>
                </>
              )}
              {isSignUp && !verificationPending && (
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    autoComplete="name"
                    required
                  />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  required
                  readOnly={verificationPending}
                />
              </div>
              {verificationPending ? (
                <div className="space-y-2">
                  <Label htmlFor="verificationCode">Email verification code</Label>
                  <Input
                    id="verificationCode"
                    value={verificationCode}
                    onChange={(event) => setVerificationCode(event.target.value)}
                    autoComplete="one-time-code"
                    required
                  />
                </div>
              ) : <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  minLength={8}
                  required
                />
                {isSignUp && (
                  <p className="text-xs text-muted-foreground">Must be at least 8 characters.</p>
                )}
              </div>}
              {notice && (
                <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
                  {notice}
                </p>
              )}
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button
                type="submit"
                className="w-full h-11 font-medium shadow-sm"
                disabled={isSubmitting || authLoading}
              >
                {isSubmitting || authLoading
                  ? "Processing..."
                  : verificationPending
                    ? "Verify email"
                    : isSignUp
                    ? "Create Account"
                    : "Sign In"}
              </Button>
              {!isSignUp && !verificationPending && (
                <p className="text-sm text-center">
                  <Link href="/forgot-password" className="font-medium text-primary hover:underline">
                    Forgot password?
                  </Link>
                </p>
              )}
              <p className="text-sm text-center text-muted-foreground">
                {isSignUp ? "Already have an account? " : "Don't have an account? "}
                <Link
                  href={isSignUp ? "/login" : "/signup"}
                  className="font-medium text-primary hover:underline"
                >
                  {isSignUp ? "Sign in" : "Create account"}
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
