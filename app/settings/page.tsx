"use client";

import { useEffect, useRef, useState } from "react";
import { useAction, useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AlertCircle, CheckCircle2, MessageSquare, Save } from "lucide-react";
import { useAuthenticatedUser } from "@/components/use-authenticated-user";
import { PageLoading } from "@/components/page-status";
import { ConfirmationDialog } from "@/components/confirmation-dialog";
import { AuthenticatedPage } from "@/components/authenticated-page";
import { useFirebaseAuth } from "@/components/firebase-auth-provider";
import {
  DEFAULT_BUSINESS_INFO,
  DEFAULT_SYSTEM_INSTRUCTION,
  LEGACY_DEFAULT_SYSTEM_INSTRUCTION,
} from "../../convex/aiSettingsDefaults";

export default function SettingsPage() {
  return (
    <AuthenticatedPage>
      <SettingsContent />
    </AuthenticatedPage>
  );
}

function SettingsContent() {
  const { user, isAuthenticated, isLoading } = useAuthenticatedUser();
  const { user: firebaseUser } = useFirebaseAuth();
  const canLoadAccountData =
    isAuthenticated && user !== undefined && user !== null;
  const oauthPopup = useRef<Window | null>(null);
  const settings = useQuery(
    api.settings.get,
    canLoadAccountData ? {} : "skip"
  );
  const upsertSettings = useMutation(api.settings.upsert);
  const setIntegrationTokenHash = useMutation(api.settings.setIntegrationTokenHash);
  const facebookConnections = useQuery(
    api.facebook.listConnections,
    canLoadAccountData ? {} : "skip"
  );
  const beginFacebookConnection = useMutation(api.facebook.beginConnection);
  const disconnectFacebookPage = useMutation(api.facebook.disconnectPage);
  const googleCalendarConnection = useQuery(
    api.googleCalendarAuth.currentConnection,
    canLoadAccountData ? {} : "skip"
  );
  const beginGoogleCalendarConnection = useMutation(
    api.googleCalendarAuth.beginConnection
  );
  const disconnectGoogleCalendar = useAction(api.googleCalendar.disconnect);
  const legacyClaimStatus = useQuery(
    api.settings.legacyClaimStatus,
    canLoadAccountData ? {} : "skip"
  );
  const claimLegacyData = useMutation(api.settings.claimLegacyData);
  const [draft, setDraft] = useState<{
    systemInstruction?: string;
    businessInfo?: string;
    operatingHours?: string;
    slotDurationMinutes?: string;
    googleWebhookSecret?: string;
  }>({});
  const [isSaving, setIsSaving] = useState(false);
  const [integrationToken, setIntegrationToken] = useState("");
  const [isGeneratingToken, setIsGeneratingToken] = useState(false);
  const [isClaimingLegacyData, setIsClaimingLegacyData] = useState(false);
  const [isConnectingFacebook, setIsConnectingFacebook] = useState(false);
  const [activeOAuthProvider, setActiveOAuthProvider] = useState<"facebook" | "googleCalendar" | null>(null);
  const [disconnectingFacebookPage, setDisconnectingFacebookPage] = useState("");
  const [facebookNotice, setFacebookNotice] = useState<{
    message: string;
    tone: "success" | "error";
  } | null>(null);
  const [isConnectingGoogleCalendar, setIsConnectingGoogleCalendar] = useState(false);
  const [isDisconnectingGoogleCalendar, setIsDisconnectingGoogleCalendar] =
    useState(false);
  const [confirmation, setConfirmation] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [googleCalendarNotice, setGoogleCalendarNotice] = useState<{
    message: string;
    tone: "success" | "error";
  } | null>(null);
  useEffect(() => {
    const handleOAuthMessage = (event: MessageEvent<unknown>) => {
      if (
        event.origin !== window.location.origin ||
        event.source !== oauthPopup.current ||
        typeof event.data !== "object" ||
        event.data === null ||
        !("type" in event.data) ||
        event.data.type !== "oauth-complete" ||
        !("provider" in event.data) ||
        !("result" in event.data) ||
        typeof event.data.result !== "string"
      ) {
        return;
      }

      const result = event.data.result;
      if (event.data.provider === "facebook") {
        const notices: Record<string, { message: string; tone: "success" | "error" }> = {
          connected: { message: "Facebook Page connection completed.", tone: "success" },
          cancelled: { message: "Facebook Page connection was cancelled.", tone: "error" },
          no_pages: { message: "No eligible Facebook Pages were found. Check Page access and try again.", tone: "error" },
          setup_required: { message: "Facebook connection is not configured. Check the setup instructions.", tone: "error" },
          error: { message: "Facebook Page connection failed. Check the setup and try again.", tone: "error" },
        };
      if (event.data.provider !== "facebook" && event.data.provider !== "googleCalendar") {
        return;
      }
        setFacebookNotice(notices[result] ?? notices.error);
        setIsConnectingFacebook(false);
      } else if (event.data.provider === "googleCalendar") {
        const notices: Record<string, { message: string; tone: "success" | "error" }> = {
          connected: { message: "Google Calendar connected successfully.", tone: "success" },
          cancelled: { message: "Google Calendar connection was cancelled.", tone: "error" },
          setup_required: { message: "Google Calendar OAuth is not configured. Check the setup instructions.", tone: "error" },
          error: { message: "Google Calendar connection failed. Check the setup and try again.", tone: "error" },
        };
        setGoogleCalendarNotice(notices[result] ?? notices.error);
        setIsConnectingGoogleCalendar(false);
      }
      oauthPopup.current = null;
      setActiveOAuthProvider(null);
    };
    window.addEventListener("message", handleOAuthMessage);
    return () => window.removeEventListener("message", handleOAuthMessage);
  }, []);
  useEffect(() => {
    if (!activeOAuthProvider) return;
    const interval = window.setInterval(() => {
      if (oauthPopup.current && !oauthPopup.current.closed) return;
      oauthPopup.current = null;
      if (activeOAuthProvider === "facebook") {
        setIsConnectingFacebook(false);
        setFacebookNotice({ message: "Facebook connection window was closed.", tone: "error" });
      } else {
        setIsConnectingGoogleCalendar(false);
        setGoogleCalendarNotice({ message: "Google Calendar connection window was closed.", tone: "error" });
      }
      setActiveOAuthProvider(null);
    }, 500);
    return () => window.clearInterval(interval);
  }, [activeOAuthProvider]);
  useEffect(() => {
    const url = new URL(window.location.href);
    const facebookResult = url.searchParams.get("facebook");
    const googleResult = url.searchParams.get("googleCalendar");
    const facebookNotices: Record<
      string,
      { message: string; tone: "success" | "error" }
    > = {
      connected: {
        message: "Facebook Page connection completed.",
        tone: "success",
      },
      cancelled: {
        message: "Facebook Page connection was cancelled.",
        tone: "error",
      },
      no_pages: {
        message: "No eligible Facebook Pages were found. Check Page access and try again.",
        tone: "error",
      },
      setup_required: {
        message: "Facebook connection is not configured. Check the setup instructions.",
        tone: "error",
      },
      error: {
        message: "Facebook Page connection failed. Check the setup and try again.",
        tone: "error",
      },
    };
    const googleNotices: Record<
      string,
      { message: string; tone: "success" | "error" }
    > = {
      connected: {
        message: "Google Calendar connected successfully.",
        tone: "success",
      },
      cancelled: {
        message: "Google Calendar connection was cancelled.",
        tone: "error",
      },
      setup_required: {
        message: "Google Calendar OAuth is not configured. Check the setup instructions.",
        tone: "error",
      },
      error: {
        message: "Google Calendar connection failed. Check the setup and try again.",
        tone: "error",
      },
    };
    if (facebookResult && facebookNotices[facebookResult]) {
      url.searchParams.delete("facebook");
    }
    if (googleResult && googleNotices[googleResult]) {
      url.searchParams.delete("googleCalendar");
    }
    if (facebookResult || googleResult) {
      window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
      const timers: number[] = [];
      if (facebookResult && facebookNotices[facebookResult]) {
        timers.push(
          window.setTimeout(
            () => setFacebookNotice(facebookNotices[facebookResult]),
            0
          )
        );
      }
      if (googleResult && googleNotices[googleResult]) {
        timers.push(
          window.setTimeout(
            () => setGoogleCalendarNotice(googleNotices[googleResult]),
            0
          )
        );
      }
      return () => timers.forEach((timer) => window.clearTimeout(timer));
    }
  }, []);

  if (isLoading) {
    return <PageLoading label="Loading settings..." />;
  }

  if (!isAuthenticated || user === null) {
    return null;
  }

  const systemInstruction =
    draft.systemInstruction ??
    (settings?.systemInstruction === LEGACY_DEFAULT_SYSTEM_INSTRUCTION
      ? DEFAULT_SYSTEM_INSTRUCTION
      : settings?.systemInstruction ?? DEFAULT_SYSTEM_INSTRUCTION);
  const businessInfo =
    draft.businessInfo ??
    (settings?.businessInfoConfigured
      ? settings.businessInfo ?? ""
      : settings?.businessInfo?.trim() || DEFAULT_BUSINESS_INFO);
  const operatingHours =
    draft.operatingHours ?? settings?.operatingHours ?? "09:00-17:00";
  const slotDurationInput =
    draft.slotDurationMinutes ?? String(settings?.slotDurationMinutes ?? 30);
  const googleWebhookSecret =
    draft.googleWebhookSecret ?? settings?.googleWebhookSecret ?? "";

  const handleSave = async () => {
    const parsedDuration = Number.parseInt(slotDurationInput, 10);
    if (!Number.isFinite(parsedDuration) || parsedDuration <= 0) {
      alert("Slot duration must be a positive number of minutes.");
      return;
    }

    setIsSaving(true);
    try {
      await upsertSettings({
        systemInstruction,
        businessInfo,
        operatingHours: operatingHours.trim() || "09:00-17:00",
        slotDurationMinutes: parsedDuration,
        googleWebhookSecret: googleWebhookSecret.trim(),
      });
      setDraft({});
      alert("Settings saved successfully!");
    } catch (error) {
      console.error("Error saving settings:", error);
      alert("Failed to save settings");
    } finally {
      setIsSaving(false);
    }
  };

  const handleGenerateIntegrationToken = async () => {
    setIsGeneratingToken(true);
    try {
      const token = Array.from(crypto.getRandomValues(new Uint8Array(32)))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
      const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(token)
      );
      const tokenHash = Array.from(new Uint8Array(digest))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
      await setIntegrationTokenHash({ tokenHash });
      setIntegrationToken(token);
    } catch (error) {
      console.error("Failed to generate integration token:", error);
      alert("Could not create an integration token. Please try again.");
    } finally {
      setIsGeneratingToken(false);
    }
  };

  const handleClaimLegacyData = async () => {
    setIsClaimingLegacyData(true);
    try {
      await claimLegacyData({});
    } catch (error) {
      console.error("Failed to claim legacy records:", error);
      alert("Could not claim the existing records. Please try again.");
    } finally {
      setIsClaimingLegacyData(false);
    }
  };

  const handleConnectFacebook = async () => {
    const popup = window.open("about:blank", "facebook-oauth", "popup,width=600,height=700");
    if (!popup) {
      setFacebookNotice({ message: "Allow popups for this site to connect Facebook.", tone: "error" });
      return;
    }
    oauthPopup.current = popup;
    setActiveOAuthProvider("facebook");
    setIsConnectingFacebook(true);
    setFacebookNotice(null);
    try {
      const stateBytes = crypto.getRandomValues(new Uint8Array(16));
      stateBytes[6] = (stateBytes[6] & 0x0f) | 0x40;
      stateBytes[8] = (stateBytes[8] & 0x3f) | 0x80;
      const stateHex = Array.from(stateBytes, (byte) =>
        byte.toString(16).padStart(2, "0")
      ).join("");
      const state = `${stateHex.slice(0, 8)}-${stateHex.slice(8, 12)}-${stateHex.slice(12, 16)}-${stateHex.slice(16, 20)}-${stateHex.slice(20)}`;
      await beginFacebookConnection({ state });
      const authToken = await firebaseUser?.getIdToken();
      if (!authToken) {
        throw new Error("Sign in again before connecting Facebook.");
      }
      const response = await fetch("/api/facebook/connect", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authToken ?? ""}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ state }),
      });
      let result: unknown;
      try {
        result = await response.json();
      } catch {
        throw new Error("Facebook connection returned an invalid response.");
      }
      if (
        !response.ok ||
        typeof result !== "object" ||
        result === null ||
        !("url" in result) ||
        typeof result.url !== "string"
      ) {
        if (
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          result.error === "setup_required"
        ) {
          setFacebookNotice({
            message: "Facebook connection is not configured. Check the setup instructions.",
            tone: "error",
          });
          popup.close();
          oauthPopup.current = null;
          setActiveOAuthProvider(null);
          setIsConnectingFacebook(false);
          return;
        }
        const serverMessage =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "Facebook connection could not be started.";
        throw new Error(serverMessage);
      }
      popup.location.assign(result.url);
    } catch (error) {
      popup.close();
      oauthPopup.current = null;
      setActiveOAuthProvider(null);
      console.error("Could not begin Facebook Page connection:", error);
      setFacebookNotice({
        message:
          error instanceof Error
            ? error.message
            : "Could not start Facebook connection. Please try again.",
        tone: "error",
      });
      setIsConnectingFacebook(false);
    }
  };

  const handleDisconnectFacebookPage = async (pageId: string) => {
    setDisconnectingFacebookPage(pageId);
    try {
      await disconnectFacebookPage({ pageId });
      setFacebookNotice({
        message: "Facebook Page disconnected.",
        tone: "success",
      });
    } catch (error) {
      console.error("Could not disconnect Facebook Page:", error);
      setFacebookNotice({
        message: "Could not disconnect this Facebook Page. Please try again.",
        tone: "error",
      });
    } finally {
      setDisconnectingFacebookPage("");
    }
  };

  const handleConnectGoogleCalendar = async () => {
    const popup = window.open("about:blank", "google-calendar-oauth", "popup,width=600,height=700");
    if (!popup) {
      setGoogleCalendarNotice({ message: "Allow popups for this site to connect Google Calendar.", tone: "error" });
      return;
    }
    oauthPopup.current = popup;
    setActiveOAuthProvider("googleCalendar");
    setIsConnectingGoogleCalendar(true);
    setGoogleCalendarNotice(null);
    try {
      const stateBytes = crypto.getRandomValues(new Uint8Array(16));
      stateBytes[6] = (stateBytes[6] & 0x0f) | 0x40;
      stateBytes[8] = (stateBytes[8] & 0x3f) | 0x80;
      const stateHex = Array.from(stateBytes, (byte) =>
        byte.toString(16).padStart(2, "0")
      ).join("");
      const state = `${stateHex.slice(0, 8)}-${stateHex.slice(8, 12)}-${stateHex.slice(12, 16)}-${stateHex.slice(16, 20)}-${stateHex.slice(20)}`;
      await beginGoogleCalendarConnection({ state });
      const authToken = await firebaseUser?.getIdToken();
      if (!authToken) {
        throw new Error("Sign in again before connecting Google Calendar.");
      }
      const response = await fetch("/api/google-calendar/connect", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authToken ?? ""}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ state }),
      });
      let result: unknown;
      try {
        result = await response.json();
      } catch {
        throw new Error("Google Calendar connection returned an invalid response.");
      }
      if (
        !response.ok ||
        typeof result !== "object" ||
        result === null ||
        !("url" in result) ||
        typeof result.url !== "string"
      ) {
        if (
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          result.error === "setup_required"
        ) {
          setGoogleCalendarNotice({
            message: "Google Calendar OAuth is not configured. Check the setup instructions.",
            tone: "error",
          });
          popup.close();
          oauthPopup.current = null;
          setActiveOAuthProvider(null);
          setIsConnectingGoogleCalendar(false);
          return;
        }
        throw new Error("Google Calendar connection could not be started.");
      }
      popup.location.assign(result.url);
    } catch (error) {
      popup.close();
      oauthPopup.current = null;
      setActiveOAuthProvider(null);
      console.error("Could not begin Google Calendar connection:", error);
      setGoogleCalendarNotice({
        message: "Could not start Google Calendar connection. Please try again.",
        tone: "error",
      });
      setIsConnectingGoogleCalendar(false);
    }
  };

  const handleDisconnectGoogleCalendar = async () => {
    setIsDisconnectingGoogleCalendar(true);
    try {
      await disconnectGoogleCalendar({});
      setGoogleCalendarNotice({
        message: "Google Calendar disconnected.",
        tone: "success",
      });
    } catch (error) {
      console.error("Could not disconnect Google Calendar:", error);
      setGoogleCalendarNotice({
        message: "Could not disconnect Google Calendar. Please try again.",
        tone: "error",
      });
    } finally {
      setIsDisconnectingGoogleCalendar(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <ConfirmationDialog
        open={confirmation !== null}
        title={confirmation?.title}
        description={confirmation?.description ?? ""}
        confirmLabel={confirmation?.confirmLabel}
        destructive={confirmation?.confirmLabel === "Disconnect"}
        onCancel={() => setConfirmation(null)}
        onConfirm={() => {
          const current = confirmation;
          setConfirmation(null);
          void current?.onConfirm();
        }}
      />
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Connect your accounts and choose how messages and appointments are handled.</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Account Data</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <h3 className="font-medium">Existing shared records</h3>
            {legacyClaimStatus === "not_started" ? (
              <>
                <p className="text-sm text-muted-foreground">
                  Existing records without an account owner are hidden. Claiming
                  them assigns all legacy messages, templates, appointments, and
                  settings to this account. This can only be done once.
                </p>
                <Button
                  variant="outline"
                  onClick={() => setConfirmation({
                    title: "Assign existing records?",
                    description: "Assign all existing shared messages, templates, appointments, and settings to this account? This can only be done once.",
                    confirmLabel: "Assign records",
                    onConfirm: handleClaimLegacyData,
                  })}
                  disabled={isClaimingLegacyData}
                >
                  {isClaimingLegacyData ? "Starting..." : "Assign existing records to this account"}
                </Button>
              </>
            ) : legacyClaimStatus === "in_progress" ? (
              <p role="status" className="text-sm text-muted-foreground">
                Assigning existing records to this account...
              </p>
            ) : legacyClaimStatus === "complete" ? (
              <p role="status" className="text-sm text-muted-foreground">
                Existing records are assigned to this account.
              </p>
            ) : legacyClaimStatus === "claimed_by_another_account" ? (
              <p className="text-sm text-muted-foreground">
                Existing records have already been claimed by another account.
              </p>
            ) : null}
          </div>

          <div className="space-y-2.5 border-t pt-5">
            <h3 className="font-medium">Optional external chatbot integration</h3>
            <p className="text-sm text-muted-foreground">
              Only needed when connecting a separate chatbot or messaging
              platform through the app API. Direct Facebook and Instagram
              connections do not need this token. It is shown only once;
              generating another replaces the previous token.
            </p>
            <Button
              variant="outline"
              onClick={() => setConfirmation({
                title: "Generate a new integration token?",
                description: "Any existing token will stop working immediately.",
                confirmLabel: "Generate token",
                onConfirm: handleGenerateIntegrationToken,
              })}
              disabled={isGeneratingToken}
            >
              {isGeneratingToken ? "Generating..." : "Generate integration token"}
            </Button>
            {integrationToken && (
              <div className="space-y-2">
                <Label htmlFor="integrationToken">Copy this token now</Label>
                <Input
                  id="integrationToken"
                  value={integrationToken}
                  readOnly
                  onFocus={(event) => event.currentTarget.select()}
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Facebook Messenger Pages</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Click below and sign in to Facebook to connect a Page and its linked
            Instagram Business account. You do not need to enter app credentials;
            the app administrator configures those once.
          </p>
          {facebookNotice && (
            <p
              role={facebookNotice.tone === "error" ? "alert" : "status"}
              aria-live="polite"
              className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm ${
                facebookNotice.tone === "error"
                  ? "border-destructive/30 bg-destructive/5 text-destructive"
                  : "border-border bg-muted/50 text-foreground"
              }`}
            >
              {facebookNotice.tone === "error" ? (
                <AlertCircle className="h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              )}
              {facebookNotice.message}
            </p>
          )}
          <Button
            variant="outline"
            onClick={handleConnectFacebook}
            disabled={isConnectingFacebook}
          >
            <MessageSquare className="mr-2 h-4 w-4" />
            {isConnectingFacebook ? "Connecting..." : "Connect Facebook Page"}
          </Button>
          <div className="space-y-3">
            {facebookConnections === undefined ? (
              <p className="text-sm text-muted-foreground">
                Loading connected Pages...
              </p>
            ) : facebookConnections.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No Facebook Pages are connected.
              </p>
            ) : (
              facebookConnections.map((connection) => (
                <div
                  key={connection.pageId}
                  className="flex flex-wrap items-center justify-between gap-3 border-t pt-3"
                >
                  <div>
                    <p className="font-medium">{connection.pageName}</p>
                    <p className="text-xs text-muted-foreground">
                      Page ID: {connection.pageId}
                    </p>
                    {connection.instagramAccountId && (
                      <p className="text-xs text-muted-foreground">
                        Instagram:{" "}
                        {connection.instagramUsername
                          ? `@${connection.instagramUsername}`
                          : connection.instagramAccountId}
                      </p>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => setConfirmation({
                      title: "Disconnect Facebook Page?",
                      description: "This will disconnect this Facebook Page and its linked Instagram account.",
                      confirmLabel: "Disconnect",
                      onConfirm: () => handleDisconnectFacebookPage(connection.pageId),
                    })}
                    disabled={disconnectingFacebookPage === connection.pageId}
                  >
                    {disconnectingFacebookPage === connection.pageId
                      ? "Disconnecting..."
                      : "Disconnect"}
                  </Button>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>TikTok Messaging</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            TikTok direct-message automation is unavailable until this app has
            approved TikTok Business Messaging API or partner access.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>AI Configuration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="systemInstruction">System Instruction</Label>
            <Textarea
              id="systemInstruction"
              value={systemInstruction}
              onChange={(e) => setDraft({ ...draft, systemInstruction: e.target.value })}
              placeholder="Enter the system instruction for the AI assistant..."
              rows={6}
            />
            <p className="text-xs text-muted-foreground">
              Editable starter guidance for the AI&apos;s tone and behavior. You can replace it with your own instructions.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="businessInfo">Business Information &amp; FAQs</Label>
            <Textarea
              id="businessInfo"
              value={businessInfo}
              onChange={(e) => setDraft({ ...draft, businessInfo: e.target.value })}
              placeholder="Add details such as your services, prices, location, policies, and answers to common questions..."
              maxLength={5000}
              rows={8}
            />
            <p className="text-xs text-muted-foreground">
              This editable starter template uses bracketed placeholders, not
              real business facts. Replace or remove them; unanswered business
              questions are marked for review. Maximum 5,000 characters (
              {businessInfo.length}/5000).
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="operatingHours">Operating Hours</Label>
            <Input
              id="operatingHours"
              value={operatingHours}
              onChange={(e) => setDraft({ ...draft, operatingHours: e.target.value })}
              placeholder="09:00-17:00"
            />
            <p className="text-xs text-muted-foreground">
              Format: HH:MM-HH:MM (24-hour format). Example: 09:00-17:00
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="slotDuration">Slot Duration (minutes)</Label>
            <Input
              id="slotDuration"
              type="number"
              min={1}
              value={slotDurationInput}
              onChange={(e) => setDraft({ ...draft, slotDurationMinutes: e.target.value })}
              placeholder="30"
            />
            <p className="text-xs text-muted-foreground">
              Duration of each appointment slot in minutes.
            </p>
          </div>

          <div className="pt-1">
            <Button onClick={handleSave} disabled={isSaving}>
              <Save className="mr-2 h-4 w-4" />
              {isSaving ? "Saving..." : "Save Settings"}
            </Button>
          </div>
        </CardContent>
      </Card>


      <Card>
        <CardHeader>
          <CardTitle>Google Calendar Integration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Click below and sign in to Google to connect your account. The app
            uses your primary calendar for availability and appointments. You
            do not need to enter OAuth credentials; the app administrator
            configures those once.
          </p>
          {googleCalendarNotice && (
            <p
              role={googleCalendarNotice.tone === "error" ? "alert" : "status"}
              aria-live="polite"
              className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm ${
                googleCalendarNotice.tone === "error"
                  ? "border-destructive/30 bg-destructive/5 text-destructive"
                  : "border-border bg-muted/50 text-foreground"
              }`}
            >
              {googleCalendarNotice.tone === "error" ? (
                <AlertCircle className="h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              )}
              {googleCalendarNotice.message}
            </p>
          )}
          {googleCalendarConnection ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
              <div>
                <p className="font-medium">{googleCalendarConnection.email}</p>
                <p className="text-xs text-muted-foreground">
                  {googleCalendarConnection.timeZone
                    ? `Primary calendar · ${googleCalendarConnection.timeZone}`
                    : "Reconnect Google Calendar to detect its time zone"}
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => setConfirmation({
                  title: "Disconnect Google Calendar?",
                  description: "The app will no longer check availability or add bookings to this calendar.",
                  confirmLabel: "Disconnect",
                  onConfirm: handleDisconnectGoogleCalendar,
                })}
                disabled={isDisconnectingGoogleCalendar}
              >
                {isDisconnectingGoogleCalendar ? "Disconnecting..." : "Disconnect"}
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              onClick={handleConnectGoogleCalendar}
              disabled={isConnectingGoogleCalendar}
            >
              {isConnectingGoogleCalendar
                ? "Connecting..."
                : "Connect Google Calendar"}
            </Button>
          )}
          <div className="space-y-2.5 border-t pt-5">
            <Label htmlFor="googleWebhookSecret">Google Calendar webhook secret</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="googleWebhookSecret"
                type="password"
                value={googleWebhookSecret}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    googleWebhookSecret: event.target.value,
                  })
                }
                placeholder="Set only if using Google Calendar push notifications"
              />
              <Button variant="outline" onClick={handleSave} disabled={isSaving}>
                <Save className="mr-2 h-4 w-4" />
                {isSaving ? "Saving..." : "Save Secret"}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Optional. Used only to verify Google Calendar push notifications.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
