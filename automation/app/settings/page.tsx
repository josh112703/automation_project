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
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function SettingsPage() {
  const router = useRouter();
  const user = useQuery(api.users.currentUser);
  const settings = useQuery(api.settings.get);
  const upsertSettings = useMutation(api.settings.upsert);

  useEffect(() => {
    if (user === null) {
      router.push("/login");
    }
  }, [user, router]);

  if (user === undefined) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (user === null) {
    return null;
  }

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

  // Update form when settings are loaded
  if (settings && !formData.systemInstruction) {
    setFormData({
      systemInstruction: settings.systemInstruction,
      operatingHours: settings.operatingHours,
      slotDurationMinutes: settings.slotDurationMinutes,
      googleCalendarId: settings.googleCalendarId || "",
      googleServiceAccountEmail: settings.googleServiceAccountEmail || "",
      googlePrivateKey: settings.googlePrivateKey || "",
      googleWebhookSecret: settings.googleWebhookSecret || "",
    });
  }

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await upsertSettings(formData);
      alert("Settings saved successfully!");
    } catch (error) {
      console.error("Error saving settings:", error);
      alert("Failed to save settings");
    } finally {
      setIsSaving(false);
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
          <CardTitle>AI Configuration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <Label htmlFor="systemInstruction">System Instruction</Label>
            <Textarea
              id="systemInstruction"
              value={formData.systemInstruction}
              onChange={(e) => setFormData({ ...formData, systemInstruction: e.target.value })}
              placeholder="Enter the system instruction for the AI assistant..."
              rows={6}
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              This instruction guides the AI's behavior when responding to messages and handling appointments.
            </p>
          </div>

          <div>
            <Label htmlFor="operatingHours">Operating Hours</Label>
            <Input
              id="operatingHours"
              value={formData.operatingHours}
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
              value={formData.slotDurationMinutes}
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
              value={formData.googleCalendarId}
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
              value={formData.googleServiceAccountEmail}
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
              value={formData.googlePrivateKey}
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
              value={formData.googleWebhookSecret}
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
