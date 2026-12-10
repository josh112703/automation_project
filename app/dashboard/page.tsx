"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, Calendar, FileText, Activity } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useConvexAuth } from "@convex-dev/auth/react";
import type { Doc } from "@/convex/_generated/dataModel";

export default function DashboardPage() {
  const router = useRouter();
  const { isLoading: authLoading, isAuthenticated } = useConvexAuth();
  const user = useQuery(api.users.currentUser, isAuthenticated ? {} : "skip");
  const messages = useQuery(
    api.messages.list,
    isAuthenticated ? { limit: 1000 } : "skip"
  );
  const appointments = useQuery(
    api.scheduler.list,
    isAuthenticated ? {} : "skip"
  );
  const templates = useQuery(
    api.templates.list,
    isAuthenticated ? {} : "skip"
  );

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [authLoading, isAuthenticated, router]);

  if (authLoading || (isAuthenticated && user === undefined)) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!isAuthenticated) {
    return null;
  }

  if (user === null) {
    return (
      <div className="container mx-auto p-6">
        <p role="alert">Your session is active, but your account profile could not be loaded.</p>
      </div>
    );
  }

  const totalMessages = messages?.length ?? 0;
  const bookedAppointments =
    appointments?.filter((appointment: Doc<"appointments">) => appointment.status === "scheduled").length ?? 0;
  const activeTemplates =
    templates?.filter((template: Doc<"templates">) => template.active).length ?? 0;
  const recentMessages = messages?.slice(0, 5) ?? [];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Messages</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalMessages}</div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Booked Appointments</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{bookedAppointments}</div>
            <p className="text-xs text-muted-foreground">Scheduled</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Templates</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeTemplates}</div>
            <p className="text-xs text-muted-foreground">Of {templates?.length ?? 0} total</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Status</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">Active</div>
            <p className="text-xs text-muted-foreground">All systems operational</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Messages */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Messages</CardTitle>
        </CardHeader>
        <CardContent>
          {recentMessages.length === 0 ? (
            <p className="text-muted-foreground">No messages yet</p>
          ) : (
            <div className="space-y-4">
              {recentMessages.map((message: Doc<"messages">) => (
                <div
                  key={message._id}
                  className="flex items-start gap-4 border-b pb-4 last:border-0 last:pb-0"
                >
                  <div className="flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{message.sender}</span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(message.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed">{message.content}</p>
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-md ${
                          message.direction === "incoming"
                            ? "border border-border bg-background text-foreground"
                            : "bg-primary text-primary-foreground"
                        }`}
                      >
                        {message.direction}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {message.platform}
                      </span>
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-md ${
                          message.status === "received"
                            ? "bg-secondary text-secondary-foreground"
                            : message.status === "replied"
                            ? "border border-border bg-background text-foreground"
                            : "bg-secondary text-foreground border border-border"
                        }`}
                      >
                        {message.status}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
