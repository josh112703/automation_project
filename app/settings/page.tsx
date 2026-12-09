"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Save, Settings } from "lucide-react";
import { useAuthenticatedUser } from "@/components/use-authenticated-user";

export default function SettingsPage() {
  const { user, isAuthenticated, isLoading } = useAuthenticatedUser();
  const settings = useQuery(api.settings.get, isAuthenticated ? {} : "skip");
  const upsertSettings = useMutation(api.settings.upsert);
  const setIntegrationTokenHash = useMutation(api.settings.setIntegrationTokenHash);
  const legacyClaimStatus = useQuery(
    api.settings.legacyClaimStatus,
    isAuthenticated ? {} : "skip"
  );
  const claimLegacyData = useMutation(api.settings.claimLegacyData);
  const [formData, setFormData] = useState({
    systemInstruction: "",
    operatingHours: "09:00-17:00",
    slotDurationMinutes: 30,
    googleCalendarId: "",
    googleServiceAccountEmail: "",
    googlePrivateKey: "",
    googleWebhookSecret: "",
  });
  const [isSaving, setIsSaving] = useState(false);
  const [integrationToken, setIntegrationToken] = useState("");
  const [isGeneratingToken, setIsGeneratingToken] = useState(false);
  const [isClaimingLegacyData, setIsClaimingLegacyData] = useState(false);

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!isAuthenticated || user === null) {
    return null;
  }

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await upsertSettings({
        systemInstruction: formData.systemInstruction || settings?.systemInstruction || "",
        operatingHours: formData.operatingHours || settings?.operatingHours || "09:00-17:00",
        slotDurationMinutes: formData.slotDurationMinutes || settings?.slotDurationMinutes || 30,
        googleCalendarId: formData.googleCalendarId || settings?.googleCalendarId,
        googleServiceAccountEmail: formData.googleServiceAccountEmail || settings?.googleServiceAccountEmail,
        googlePrivateKey: formData.googlePrivateKey || settings?.googlePrivateKey,
        googleWebhookSecret: formData.googleWebhookSecret || settings?.googleWebhookSecret,
      });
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

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center space-x-2">
        <Settings className="h-8 w-8" />
        <h1 className="text-3xl font-bold">Settings</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account Data</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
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
                  onClick={handleClaimLegacyData}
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

          <div className="space-y-2 border-t pt-4">
            <h3 className="font-medium">External integrations</h3>
            <p className="text-sm text-muted-foreground">
              Generate a bearer token for this account to authorize external
              messaging and availability-check requests. The token is shown
              only once; generating another replaces the previous token.
            </p>
            <Button
              variant="outline"
              onClick={handleGenerateIntegrationToken}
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
          <CardTitle>AI Configuration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <Label htmlFor="systemInstruction">System Instruction</Label>
            <Textarea
              id="systemInstruction"
              value={formData.systemInstruction || settings?.systemInstruction || ""}
              onChange={(e) => setFormData({ ...formData, systemInstruction: e.target.value })}
              placeholder="Enter the system instruction for the AI assistant..."
              rows={6}
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              This instruction guides the AI&apos;s behavior when responding to messages and handling appointments.
            </p>
          </div>

          <div>
            <Label htmlFor="operatingHours">Operating Hours</Label>
            <Input
              id="operatingHours"
              value={formData.operatingHours || settings?.operatingHours || "09:00-17:00"}
              onChange={(e) => setFormData({ ...formData, operatingHours: e.target.value })}
              placeholder="09:00-17:00"
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Format: HH:MM-HH:MM (24-hour format). Example: 09:00-17:00
            </p>
          </div>

          <div>
            <Label htmlFor="slotDuration">Slot Duration (minutes)</Label>
            <Input
              id="slotDuration"
              type="number"
              value={formData.slotDurationMinutes || settings?.slotDurationMinutes || 30}
              onChange={(e) => setFormData({ ...formData, slotDurationMinutes: parseInt(e.target.value) || 30 })}
              placeholder="30"
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Duration of each appointment slot in minutes.
            </p>
          </div>

          <Button onClick={handleSave} disabled={isSaving}>
            <Save className="mr-2 h-4 w-4" />
            {isSaving ? "Saving..." : "Save Settings"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Environment Variables</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="geminiKey">Google Gemini API Key</Label>
            <Input
              id="geminiKey"
              type="password"
              value={process.env.NEXT_PUBLIC_GEMINI_API_KEY || ""}
              disabled
              placeholder="Set in .env.local file"
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Set GEMINI_API_KEY in your .env.local file. This field is read-only.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Google Calendar Integration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="googleCalendarId">Google Calendar ID</Label>
            <Input
              id="googleCalendarId"
              value={formData.googleCalendarId || settings?.googleCalendarId || ""}
              onChange={(e) => setFormData({ ...formData, googleCalendarId: e.target.value })}
              placeholder="primary@example.com"
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              The email address or ID of your Google Calendar. Share your calendar with your service account.
            </p>
          </div>

          <div>
            <Label htmlFor="googleServiceAccountEmail">Service Account Email</Label>
            <Input
              id="googleServiceAccountEmail"
              value={formData.googleServiceAccountEmail || settings?.googleServiceAccountEmail || ""}
              onChange={(e) => setFormData({ ...formData, googleServiceAccountEmail: e.target.value })}
              placeholder="service-account@project.iam.gserviceaccount.com"
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Email address of your Google Cloud service account.
            </p>
          </div>

          <div>
            <Label htmlFor="googlePrivateKey">Service Account Private Key</Label>
            <Textarea
              id="googlePrivateKey"
              value={formData.googlePrivateKey || settings?.googlePrivateKey || ""}
              onChange={(e) => setFormData({ ...formData, googlePrivateKey: e.target.value })}
              placeholder="-----BEGIN PRIVATE KEY-----\n..."
              rows={4}
              className="mt-2 font-mono text-xs"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Private key from your Google Cloud service account JSON file. Keep this secure!
            </p>
          </div>

          <div>
            <Label htmlFor="googleWebhookSecret">Webhook Secret</Label>
            <Input
              id="googleWebhookSecret"
              type="password"
              value={formData.googleWebhookSecret || settings?.googleWebhookSecret || ""}
              onChange={(e) => setFormData({ ...formData, googleWebhookSecret: e.target.value })}
              placeholder="Your webhook secret"
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Secret for verifying Google Calendar webhook notifications.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
