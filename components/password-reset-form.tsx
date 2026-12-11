"use client";

import { useState } from "react";
import { sendPasswordResetEmail } from "firebase/auth";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFirebaseAuth } from "@/components/firebase-auth-provider";
import { getFirebaseAuthErrorMessage } from "@/lib/firebase-auth-errors";
import { getDiagnosticMessage } from "@/lib/admin-diagnostics";

export function PasswordResetForm() {
  const { auth, configurationError, user } = useFirebaseAuth();
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!auth) {
      setError(configurationError ?? "Firebase authentication is unavailable.");
      return;
    }

    setIsSubmitting(true);
    try {
      await sendPasswordResetEmail(auth, email.trim().toLowerCase());
      setNotice("If an account exists for that email, a password reset email has been sent.");
    } catch (resetError) {
      console.error("Firebase password reset failed:", resetError);
      setError(getFirebaseAuthErrorMessage(resetError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-muted/20 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Reset your password</CardTitle>
          <p className="text-sm text-muted-foreground">
            We’ll email you a secure link to choose a new password.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reset-email">Email address</Label>
              <Input
                id="reset-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            {configurationError && (
              <p role="alert" className="text-sm text-destructive">
                {getDiagnosticMessage(configurationError, user)}
              </p>
            )}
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
              className="w-full"
              disabled={isSubmitting || Boolean(configurationError)}
            >
              {isSubmitting ? "Sending..." : "Send password reset link"}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              <Link href="/login" className="font-medium text-primary hover:underline">
                Back to sign in
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
