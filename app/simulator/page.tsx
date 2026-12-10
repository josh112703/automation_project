"use client";

import { useState } from "react";
import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, Send, Bot, User, Calendar, Clock } from "lucide-react";
import { useAuthenticatedUser } from "@/components/use-authenticated-user";
import type { Doc } from "@/convex/_generated/dataModel";
import { EmptyState, PageLoading } from "@/components/page-status";

export default function SimulatorPage() {
  const { user, isAuthenticated, isLoading } = useAuthenticatedUser();
  const messages = useQuery(
    api.messages.list,
    isAuthenticated ? { limit: 50 } : "skip"
  );
  const appointments = useQuery(
    api.scheduler.list,
    isAuthenticated ? {} : "skip"
  );
  const sendMessage = useMutation(api.messages.send);
  const processMessage = useAction(api.aiAction.processMessage);
  const [sender, setSender] = useState("customer@example.com");
  const [content, setContent] = useState("");
  const [platform, setPlatform] = useState<
    "web" | "whatsapp" | "messenger" | "instagram"
  >("web");
  const [isProcessing, setIsProcessing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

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
      console.error("Error sending message:", error);
      setNotice(
        error instanceof Error
          ? `Message failed: ${error.message}`
          : "Message failed. Please try again."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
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
      <h1 className="text-3xl font-bold tracking-tight">Message Simulator</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chat Simulator */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Chat Simulator</CardTitle>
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
                  <Input
                    id="message"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Type your message here..."
                    disabled={isProcessing}
                  />
                </div>
                <Button onClick={handleSendMessage} disabled={isProcessing || !content.trim()}>
                  <Send className="mr-2 h-4 w-4" />
                  {isProcessing ? "Processing..." : "Send Message"}
                </Button>
                {notice && (
                  <p
                    role="alert"
                    className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" />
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
                            ? "bg-card text-card-foreground border border-border shadow-sm"
                            : "bg-primary text-primary-foreground shadow-sm"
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
                  {todayAppointments.map((appointment: any) => (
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
                    </div>
                  ))}
                </div>
              )}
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

          {/* Tips */}
          <Card>
            <CardHeader>
              <CardTitle>Tips</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-2">
              <p>• Set up templates in the Templates page</p>
              <p>• Configure AI instructions in Settings</p>
              <p>• Test different message types</p>
              <p>• Watch for automated AI responses</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
