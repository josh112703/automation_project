"use client";

import { useState } from "react";
import { useAuthActions } from "@convex-dev/auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PasswordResetForm() {
  const { signIn } = useAuthActions();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [codeRequested, setCodeRequested] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setIsSubmitting(true);

    try {
      if (!codeRequested) {
        await signIn("password", {
          flow: "reset",
          email: email.trim().toLowerCase(),
          redirectTo: `${window.location.origin}/forgot-password`,
        });
        setCodeRequested(true);
        setNotice("If an account exists for that email, a reset code has been sent.");
      } else {
        await signIn("password", {
          flow: "reset-verification",
          email: email.trim().toLowerCase(),
          code: code.trim(),
          newPassword,
        });
        router.replace("/dashboard");
      }
    } catch (resetError) {
      console.error("Password reset failed:", resetError);
      setError(
        resetError instanceof Error
          ? resetError.message
          : "Password reset failed. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-muted/20 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{codeRequested ? "Choose a new password" : "Reset your password"}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {codeRequested
              ? "Enter the code from your email and choose a new password."
              : "We’ll email you a secure password reset code."}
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
                readOnly={codeRequested}
                required
              />
            </div>
            {codeRequested && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="reset-code">Reset code</Label>
                  <Input
                    id="reset-code"
                    autoComplete="one-time-code"
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-password">New password</Label>
                  <Input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Must be at least 8 characters.
                  </p>
                </div>
              </>
            )}
            {notice && <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{notice}</p>}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button className="w-full" disabled={isSubmitting}>
              {isSubmitting
                ? "Processing..."
                : codeRequested
                  ? "Reset password"
                  : "Send reset code"}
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
