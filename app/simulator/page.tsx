"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  AlertCircle,
  Send,
  Bot,
  User,
  Calendar,
  Clock,
  RotateCcw,
  CheckCircle2,
} from "lucide-react";
import { useAuthenticatedUser } from "@/components/use-authenticated-user";
import { useFirebaseAuth } from "@/components/firebase-auth-provider";
import { isAdminDiagnosticsUser } from "@/lib/admin-diagnostics";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { EmptyState, PageLoading } from "@/components/page-status";
import { ConfirmationDialog } from "@/components/confirmation-dialog";
import { AuthenticatedPage } from "@/components/authenticated-page";

export default function SimulatorPage() {
  return (
    <AuthenticatedPage>
      <SimulatorContent />
    </AuthenticatedPage>
  );
}

function SimulatorContent() {
  const { user, isAuthenticated, isLoading } = useAuthenticatedUser();
  const { user: firebaseUser } = useFirebaseAuth();
  const canLoadAccountData =
    isAuthenticated && user !== undefined && user !== null;
  const messages = useQuery(
    api.messages.list,
    canLoadAccountData ? { limit: 50 } : "skip"
  );
  const appointments = useQuery(
    api.scheduler.list,
    canLoadAccountData ? {} : "skip"
  );
  const sendMessage = useMutation(api.messages.send);
  const processMessage = useAction(api.aiAction.processMessage);
  const cancelAppointment = useAction(api.googleCalendar.cancelAppointment);
  const [sender, setSender] = useState("customer@example.com");
  const [content, setContent] = useState("");
  const messageInputRef = useRef<HTMLTextAreaElement>(null);
  const [platform, setPlatform] = useState<
    "web" | "whatsapp" | "messenger" | "instagram"
  >("web");
  const [isProcessing, setIsProcessing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeTone, setNoticeTone] = useState<"error" | "success">("error");
  const [cancellingAppointmentId, setCancellingAppointmentId] = useState<Id<"appointments"> | null>(null);
  const [appointmentToCancel, setAppointmentToCancel] = useState<Id<"appointments"> | null>(null);

  useLayoutEffect(() => {
    const input = messageInputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 240)}px`;
    input.style.overflowY = input.scrollHeight > 240 ? "auto" : "hidden";
  }, [content]);

  const applyMockMessengerEvent = () => {
    setNoticeTone("success");
    setPlatform("messenger");
    setSender("mock_messenger_psid");
    setContent("Hi, do you have anything open tomorrow at 10:00 AM?");
    setNotice("Messenger test prompt loaded. Sending runs through the simulator, not a live webhook.");
  };

  const applyMockInstagramEvent = () => {
    setNoticeTone("success");
    setPlatform("instagram");
    setSender("@mock_instagram_user");
    setContent("hello");
    setNotice("Instagram test prompt loaded. Sending runs through the simulator, not a live webhook.");
  };

  const applyMockCalendarEvent = (available: boolean) => {
    setNoticeTone("success");
    setPlatform("web");
    setSender("calendar-test@example.com");
    setContent("I need to book tomorrow at 10:00 AM");
    setNotice(
      available
        ? "Google Calendar test prompt loaded. Availability is determined by your connected calendar; this does not mock an open slot."
        : "Google Calendar test prompt loaded. Availability is determined by your connected calendar; this does not mock a conflict."
    );
  };

  const resetSimulatorForm = () => {
    setSender("customer@example.com");
    setContent("");
    setPlatform("web");
    setNotice(null);
    setNoticeTone("error");
  };

  const handleCancelAppointment = async (appointmentId: Id<"appointments">) => {
    setCancellingAppointmentId(appointmentId);
    setNotice(null);
    try {
      await cancelAppointment({ appointmentId });
      setNoticeTone("success");
      setNotice("Appointment cancelled.");
    } catch (error) {
      console.error("Could not cancel appointment:", error);
      setNoticeTone("error");
      setNotice(
        error instanceof Error ? error.message : "Could not cancel appointment."
      );
    } finally {
      setCancellingAppointmentId(null);
    }
  };

  if (isLoading) {
    return <PageLoading label="Loading simulator..." />;
  }

  if (!isAuthenticated || user === null) {
    return null;
  }
  if (messages === undefined || appointments === undefined) {
    return <PageLoading label="Loading simulator data..." />;
  }

  const handleSendMessage = async () => {
    if (!sender.trim()) {
      setNotice("Enter a sender before sending a message.");
      return;
    }
    if (!content.trim()) {
      setNotice("Enter a message before sending.");
      return;
    }

    setIsProcessing(true);
    setNotice(null);
    setNoticeTone("error");
    try {
      const messageId = await sendMessage({
        sender: sender.trim(),
        content: content.trim(),
        direction: "incoming",
        platform,
      });

      await processMessage({
        sender: sender.trim(),
        content: content.trim(),
        platform,
        messageId,
      });

      setContent("");
    } catch (error) {
      const canSeeDetails = isAdminDiagnosticsUser({
        email: firebaseUser?.email ?? null,
        emailVerified: firebaseUser?.emailVerified ?? false,
      });
      if (canSeeDetails) {
        console.error("Error sending message:", error);
      }
      setNoticeTone("error");
      setNotice(
        canSeeDetails && error instanceof Error
          ? `Message failed: ${error.message}`
          : "The AI service is temporarily unavailable. Please try again shortly."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
  const todayAppointments = appointments.filter(
    (appointment: Doc<"appointments">) => appointment.date === today
  );
  const orderedMessages = [...messages].reverse();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <ConfirmationDialog
        open={appointmentToCancel !== null}
        title="Cancel appointment?"
        description={(() => {
          const appointment = appointments.find((item) => item._id === appointmentToCancel);
          return appointment
            ? `Cancel the appointment on ${appointment.date} at ${appointment.timeSlot}?`
            : "Cancel this appointment?";
        })()}
        confirmLabel="Cancel appointment"
        destructive
        onCancel={() => setAppointmentToCancel(null)}
        onConfirm={() => {
          if (appointmentToCancel) {
            const id = appointmentToCancel;
            setAppointmentToCancel(null);
            void handleCancelAppointment(id);
          }
        }}
      />
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Test a conversation</h1>
        <p className="mt-1 text-sm text-muted-foreground">Preview a customer message and the reply your settings would send.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chat Simulator */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Enter a test message</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Message Input */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="sender">Sender</Label>
                  <Input
                    id="sender"
                    value={sender}
                    onChange={(e) => setSender(e.target.value)}
                    placeholder="customer@example.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="platform">Platform</Label>
                  <Select
                    value={platform}
                    onValueChange={(value) =>
                      setPlatform(
                        value as "web" | "whatsapp" | "messenger" | "instagram"
                      )
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="web">Web</SelectItem>
                      <SelectItem value="whatsapp">WhatsApp</SelectItem>
                      <SelectItem value="messenger">Messenger</SelectItem>
                      <SelectItem value="instagram">Instagram</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="message">Message</Label>
                  <Textarea
                    id="message"
                    ref={messageInputRef}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Type your message here..."
                    disabled={isProcessing}
                    rows={1}
                    className="min-h-[60px] resize-none overflow-hidden"
                  />
                </div>
                <Button onClick={handleSendMessage} disabled={isProcessing || !content.trim()}>
                  <Send className="mr-2 h-4 w-4" />
                  {isProcessing ? "Processing..." : "Send Message"}
                </Button>
                {notice && (
                  <p
                    role={noticeTone === "error" ? "alert" : "status"}
                    aria-live="polite"
                    className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm ${
                      noticeTone === "error"
                        ? "border-destructive/30 bg-destructive/5 text-destructive"
                        : "border-border bg-muted/50 text-foreground"
                    }`}
                  >
                    {noticeTone === "error" ? (
                      <AlertCircle className="h-4 w-4 shrink-0" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    )}
                    {notice}
                  </p>
                )}
              </div>

              {/* Message History */}
              <div className="border border-border rounded-lg p-4 h-96 overflow-y-auto space-y-4 bg-muted/40">
                {orderedMessages.length === 0 ? (
                  <EmptyState
                    title="No messages in this simulator"
                    description="Send a test message to preview routing and automated replies."
                  />
                ) : (
                  orderedMessages.map((message: Doc<"messages">) => (
                    <div
                      key={message._id}
                      className={`flex ${
                        message.direction === "incoming" ? "justify-start" : "justify-end"
                      }`}
                    >
                      <div
                        className={`max-w-[70%] rounded-lg p-3 ${
                          message.direction === "incoming"
                            ? "bg-card text-card-foreground border border-border"
                            : "bg-primary text-primary-foreground"
                        }`}
                      >
                        <div className="flex items-center space-x-2 mb-1">
                          {message.direction === "incoming" ? (
                            <User className="h-4 w-4" />
                          ) : (
                            <Bot className="h-4 w-4" />
                          )}
                          <span className="text-xs font-medium">{message.sender}</span>
                          <Badge
                            variant="outline"
                            className={`text-xs ${
                              message.direction === "incoming"
                                ? ""
                                : "border-primary-foreground/30 text-primary-foreground"
                            }`}
                          >
                            {message.platform}
                          </Badge>
                        </div>
                        <p className="text-sm">{message.content}</p>
                        <p className="text-xs opacity-75 mt-1">
                          {new Date(message.timestamp).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Side Panel */}
        <div className="space-y-6">
          {/* Today's Appointments */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Calendar className="h-5 w-5" />
                <span>Today&apos;s Appointments</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {todayAppointments.length === 0 ? (
                <EmptyState
                  title="No appointments today"
                  description="Scheduled simulator bookings will appear here."
                />
              ) : (
                <div className="space-y-2">
                  {                  todayAppointments.map((appointment: Doc<"appointments">) => (
                    <div key={appointment._id} className="border rounded p-3">
                      <div className="flex items-center space-x-2 mb-1">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{appointment.timeSlot}</span>
                      </div>
                      <p className="text-sm">{appointment.clientName}</p>
                      <Badge
                        variant={
                          appointment.status === "scheduled"
                            ? "default"
                            : appointment.status === "completed"
                            ? "secondary"
                            : "destructive"
                        }
                        className="mt-2"
                      >
                        {appointment.status}
                      </Badge>
                      {appointment.status === "scheduled" && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="mt-2 w-full"
                          disabled={cancellingAppointmentId === appointment._id}
                          onClick={() => setAppointmentToCancel(appointment._id)}
                        >
                          {cancellingAppointmentId === appointment._id
                            ? "Cancelling..."
                            : "Cancel appointment"}
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Provider Test Prompts */}
          <Card>
            <CardHeader>
              <CardTitle>Provider Test Prompts</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Badge variant="secondary" className="mb-1">
                Simulator prompts only
              </Badge>
              <Button
                variant="outline"
                className="w-full justify-start text-left"
                onClick={applyMockMessengerEvent}
              >
                Messenger message
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start text-left"
                onClick={applyMockInstagramEvent}
              >
                Instagram message
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start text-left"
                onClick={() => applyMockCalendarEvent(true)}
              >
                Google: available slot
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start text-left"
                onClick={() => applyMockCalendarEvent(false)}
              >
                Google: busy slot
              </Button>
              <Button
                variant="ghost"
                className="w-full justify-start text-left"
                onClick={resetSimulatorForm}
              >
                <RotateCcw className="mr-2 h-4 w-4" />
                Reset simulator fields
              </Button>
            </CardContent>
          </Card>

          {/* Quick Test Messages */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Test Messages</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                variant="outline"
                className="w-full justify-start text-left"
                onClick={() => setContent("Hello, I'd like to book an appointment")}
              >
                Book appointment
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start text-left"
                onClick={() => setContent("What are your business hours?")}
              >
                Ask about hours
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start text-left"
                onClick={() => setContent("I need to schedule for tomorrow at 10:00 AM")}
              >
                Specific time request
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start text-left"
                onClick={() => setContent("hello")}
              >
                Template trigger
              </Button>
            </CardContent>
          </Card>

        </div>
      </div>
    </div>
  );
}
