"use client";

import { useState, type FormEvent } from "react";
import { useMutation } from "convex/react";
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from "firebase/auth";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/password-input";
import { PageLoading } from "@/components/page-status";
import { useAuthenticatedUser } from "@/components/use-authenticated-user";
import { useFirebaseAuth } from "@/components/firebase-auth-provider";
import { getFirebaseAuthErrorMessage } from "@/lib/firebase-auth-errors";
import { AuthenticatedPage } from "@/components/authenticated-page";

type Notice = {
  message: string;
  tone: "success" | "error";
};

export default function ProfilePage() {
  return (
    <AuthenticatedPage>
      <ProfileContent />
    </AuthenticatedPage>
  );
}

function ProfileContent() {
  const { user, isAuthenticated, isLoading } = useAuthenticatedUser();
  const { auth, user: firebaseUser } = useFirebaseAuth();
  const updateProfile = useMutation(api.users.updateProfile);
  const [name, setName] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [profileNotice, setProfileNotice] = useState<Notice | null>(null);
  const [passwordNotice, setPasswordNotice] = useState<Notice | null>(null);

  if (isLoading) {
    return <PageLoading label="Loading profile..." />;
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  const profileName = name ?? user.name ?? "";

  const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = profileName.trim();
    if (!trimmedName || trimmedName.length > 100) {
      setProfileNotice({
        message: "Name must be between 1 and 100 characters.",
        tone: "error",
      });
      return;
    }

    setIsSavingProfile(true);
    setProfileNotice(null);
    try {
      await updateProfile({ name: trimmedName });
      setName(trimmedName);
      setProfileNotice({ message: "Profile updated.", tone: "success" });
    } catch (error) {
      console.error("Could not update profile:", error);
      setProfileNotice({
        message: "Could not update your profile. Please try again.",
        tone: "error",
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordNotice(null);

    if (newPassword !== confirmPassword) {
      setPasswordNotice({
        message: "The new passwords do not match.",
        tone: "error",
      });
      return;
    }
    if (newPassword.length < 8) {
      setPasswordNotice({
        message: "New password must be at least 8 characters.",
        tone: "error",
      });
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordNotice({
        message: "New password must be different from the current password.",
        tone: "error",
      });
      return;
    }
    if (
      !auth ||
      !firebaseUser?.email ||
      !firebaseUser.providerData.some((provider) => provider.providerId === "password")
    ) {
      setPasswordNotice({
        message: "This account does not have an email/password sign-in method.",
        tone: "error",
      });
      return;
    }

    setIsChangingPassword(true);
    try {
      const credential = EmailAuthProvider.credential(
        firebaseUser.email,
        currentPassword
      );
      await reauthenticateWithCredential(firebaseUser, credential);
      await updatePassword(firebaseUser, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordNotice({
        message: "Password changed.",
        tone: "success",
      });
    } catch (error) {
      setPasswordNotice({
        message: getFirebaseAuthErrorMessage(error),
        tone: "error",
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-8 sm:px-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your account details and password.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Profile details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="profile-name">Name</Label>
              <Input
                id="profile-name"
                autoComplete="name"
                maxLength={100}
                value={profileName}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-email">Email address</Label>
              <Input
                id="profile-email"
                type="email"
                value={user.email ?? ""}
                readOnly
                aria-describedby="email-change-note"
              />
              <p id="email-change-note" className="text-xs text-muted-foreground">
                Email changes require verification and are not available yet.
              </p>
            </div>
            {profileNotice && (
              <p
                role={profileNotice.tone === "error" ? "alert" : "status"}
                aria-live="polite"
                className={`text-sm ${
                  profileNotice.tone === "error"
                    ? "text-destructive"
                    : "text-muted-foreground"
                }`}
              >
                {profileNotice.message}
              </p>
            )}
            <Button type="submit" disabled={isSavingProfile}>
              {isSavingProfile ? "Saving..." : "Save profile"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Change password</CardTitle>
          <p className="text-sm text-muted-foreground">
            Change the password used to sign in with email.
          </p>
        </CardHeader>
        <CardContent>
          {firebaseUser?.providerData.some(
            (provider) => provider.providerId === "password"
          ) ? (
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="current-password">Current password</Label>
                <PasswordInput
                  id="current-password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-password">New password</Label>
                <PasswordInput
                  id="new-password"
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
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm new password</Label>
                <PasswordInput
                  id="confirm-password"
                  autoComplete="new-password"
                  minLength={8}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                />
              </div>
              {passwordNotice && (
                <p
                  role={passwordNotice.tone === "error" ? "alert" : "status"}
                  aria-live="polite"
                  className={`text-sm ${
                    passwordNotice.tone === "error"
                      ? "text-destructive"
                      : "text-muted-foreground"
                  }`}
                >
                  {passwordNotice.message}
                </p>
              )}
              <Button type="submit" disabled={isChangingPassword}>
                {isChangingPassword ? "Changing password..." : "Change password"}
              </Button>
            </form>
          ) : (
            <p className="text-sm text-muted-foreground">
              This account does not have an email/password sign-in method. Manage
              your password with the provider you use to sign in.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
