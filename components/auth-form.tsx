"use client";

import { useEffect, useState } from "react";
import {
  FacebookAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateFirebaseProfile,
} from "firebase/auth";
import { FirebaseError } from "firebase/app";
import { useConvexAuth } from "convex/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/password-input";
import { useFirebaseAuth } from "@/components/firebase-auth-provider";
import { getFirebaseAuthErrorMessage } from "@/lib/firebase-auth-errors";
import { getDiagnosticMessage } from "@/lib/admin-diagnostics";

type AuthFormProps = {
  mode: "signIn" | "signUp";
};

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const {
    auth,
    user: firebaseUser,
    isLoading: firebaseLoading,
    configurationError,
  } = useFirebaseAuth();
  const { isAuthenticated, isLoading: convexAuthLoading } = useConvexAuth();
  const authLoading = firebaseLoading || convexAuthLoading;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [isResendingVerification, setIsResendingVerification] = useState(false);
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
      if (!auth) {
        throw new Error(configurationError ?? "Firebase authentication is unavailable.");
      }

      const normalizedEmail = email.trim().toLowerCase();
      if (isSignUp) {
        const credential = await createUserWithEmailAndPassword(
          auth,
          normalizedEmail,
          password
        );
        await updateFirebaseProfile(credential.user, {
          displayName: name.trim(),
        });
        await sendEmailVerification(credential.user);
        await signOut(auth);
        setPassword("");
        setNotice("Check your email for a verification link, then sign in.");
      } else {
        const credential = await signInWithEmailAndPassword(
          auth,
          normalizedEmail,
          password
        );
        if (credential.user.email && !credential.user.emailVerified) {
          await signOut(auth);
          setError("Verify your email address before signing in. Check your inbox for the Firebase verification link.");
        }
      }
    } catch (authError) {
      console.error("Authentication failed:", authError);
      setError(getFirebaseAuthErrorMessage(authError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOAuthSignIn = async (provider: "google" | "facebook") => {
    setError("");
    setIsSubmitting(true);

    try {
      if (!auth) {
        throw new Error(configurationError ?? "Firebase authentication is unavailable.");
      }
      const providerInstance =
        provider === "google"
          ? new GoogleAuthProvider()
          : new FacebookAuthProvider();
      if (provider === "facebook") {
        providerInstance.addScope("email");
      }
      const result = await signInWithPopup(auth, providerInstance);
      if (result.user.email && !result.user.emailVerified) {
        await signOut(auth);
        setError("Verify your email address before continuing.");
      }
    } catch (authError) {
      if (
        !(
          authError instanceof FirebaseError &&
          authError.code === "auth/popup-closed-by-user"
        )
      ) {
        console.error(`${provider} authentication failed:`, authError);
      }
      setError(getFirebaseAuthErrorMessage(authError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!auth || !firebaseUser) {
      setError(configurationError ?? "Sign in to resend the verification email.");
      return;
    }

    setIsResendingVerification(true);
    setError("");
    setNotice("");
    try {
      await sendEmailVerification(firebaseUser);
      setNotice("A new verification link has been sent to your email.");
    } catch (verificationError) {
      console.error("Could not resend Firebase verification email:", verificationError);
      setError(getFirebaseAuthErrorMessage(verificationError));
    } finally {
      setIsResendingVerification(false);
    }
  };

  const handleUnverifiedSignOut = async () => {
    if (!auth) {
      return;
    }
    try {
      await signOut(auth);
      setNotice("After verifying your email, sign in again.");
      setError("");
    } catch (signOutError) {
      console.error("Could not sign out unverified account:", signOutError);
      setError(getFirebaseAuthErrorMessage(signOutError));
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="mb-4 inline-flex">
            <BrandMark className="h-16 w-16 drop-shadow-[0_12px_18px_rgba(99,70,216,0.18)]" />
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
              {firebaseUser?.email && !firebaseUser.emailVerified ? (
                <div className="space-y-3 rounded-md border border-border p-3">
                  <p className="text-sm text-muted-foreground">
                    Verify {firebaseUser.email} before signing in.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={handleResendVerification}
                    disabled={isResendingVerification || authLoading}
                  >
                    {isResendingVerification ? "Sending..." : "Resend verification email"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    onClick={handleUnverifiedSignOut}
                    disabled={authLoading}
                  >
                    Sign out
                  </Button>
                </div>
              ) : null}
              {configurationError && (
                <p role="alert" className="text-sm text-destructive">
                  {getDiagnosticMessage(configurationError, firebaseUser)}
                </p>
              )}
              {firebaseUser?.email && !firebaseUser.emailVerified ? null : (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full h-11"
                    onClick={() => handleOAuthSignIn("google")}
                    disabled={isSubmitting || authLoading || Boolean(configurationError)}
                  >
                    Continue with Google
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full h-11"
                    onClick={() => handleOAuthSignIn("facebook")}
                    disabled={isSubmitting || authLoading || Boolean(configurationError)}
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
              {isSignUp && (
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
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <PasswordInput
                  id="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  minLength={8}
                  required
                />
                {isSignUp && (
                  <p className="text-xs text-muted-foreground">
                    Must be at least 8 characters.
                  </p>
                )}
              </div>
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
                disabled={
                  isSubmitting || authLoading || Boolean(configurationError)
                }
              >
                {isSubmitting || authLoading
                  ? "Processing..."
                  : isSignUp
                    ? "Create Account"
                    : "Sign In"}
              </Button>
              {!isSignUp && (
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
              {isSignUp && (
                <p className="text-xs text-center leading-relaxed text-muted-foreground">
                  By creating an account, you agree to the{" "}
                  <Link href="/terms-of-service" className="font-medium text-primary hover:underline">
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy-policy" className="font-medium text-primary hover:underline">
                    Privacy Policy
                  </Link>
                  .
                </p>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
