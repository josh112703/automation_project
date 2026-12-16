"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { MessageSquare, Calendar, FileText, ArrowRight } from "lucide-react";
import type { Doc } from "@/convex/_generated/dataModel";
import { useAuthenticatedUser } from "@/components/use-authenticated-user";
import { EmptyState, PageError, PageLoading } from "@/components/page-status";
import { AuthenticatedPage } from "@/components/authenticated-page";

export default function DashboardPage() {
  return (
    <AuthenticatedPage>
      <DashboardContent />
    </AuthenticatedPage>
  );
}

function DashboardContent() {
  const { user, isAuthenticated, isLoading } = useAuthenticatedUser();
  const canLoadAccountData =
    isAuthenticated && user !== undefined && user !== null;
  const messages = useQuery(
    api.messages.list,
    canLoadAccountData ? { limit: 5 } : "skip"
  );
  const totalMessages =
    useQuery(api.messages.count, canLoadAccountData ? {} : "skip") ?? 0;
  const appointments = useQuery(
    api.scheduler.list,
    canLoadAccountData ? {} : "skip"
  );
  const templates = useQuery(
    api.templates.list,
    canLoadAccountData ? {} : "skip"
  );

  if (isLoading) {
    return <PageLoading label="Loading dashboard..." />;
  }

  if (!isAuthenticated) {
    return null;
  }

  if (user === null) {
    return (
      <PageError
        title="Account profile unavailable"
        description="Your session is active, but your account profile could not be loaded. Sign out and try again."
      />
    );
  }

  const isLoadingData =
    messages === undefined || appointments === undefined || templates === undefined;
  if (isLoadingData) {
    return <PageLoading label="Loading dashboard data..." />;
  }

  const bookedAppointments =
    appointments?.filter((appointment: Doc<"appointments">) => appointment.status === "scheduled").length ?? 0;
  const activeTemplates =
    templates?.filter((template: Doc<"templates">) => template.active).length ?? 0;
  const recentMessages = messages?.slice(0, 5) ?? [];

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 sm:py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Workspace overview</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">Dashboard</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">A quick look at your messages, appointments, and saved replies.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/simulator" className="inline-flex h-10 items-center gap-2 rounded-md border border-border bg-card px-4 text-sm font-medium transition-colors hover:bg-muted">
            Try a conversation <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/templates" className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
            Manage replies
          </Link>
        </div>
      </header>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="border-border/80 shadow-[0_1px_2px_rgba(37,37,43,0.04)]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Messages</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalMessages}</div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>

        <Card className="border-border/80 shadow-[0_1px_2px_rgba(37,37,43,0.04)]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Booked Appointments</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{bookedAppointments}</div>
            <p className="text-xs text-muted-foreground">Scheduled</p>
          </CardContent>
        </Card>

        <Card className="border-border/80 shadow-[0_1px_2px_rgba(37,37,43,0.04)]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Templates</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeTemplates}</div>
            <p className="text-xs text-muted-foreground">Of {templates?.length ?? 0} total</p>
          </CardContent>
        </Card>

      </div>

      {/* Recent Messages */}
      <Card className="border-border/80 shadow-[0_1px_2px_rgba(37,37,43,0.04)]">
        <CardHeader>
          <CardTitle>Recent Messages</CardTitle>
        </CardHeader>
        <CardContent>
          {recentMessages.length === 0 ? (
            <EmptyState
              title="No recent messages"
              description="Messages from your connected channels and simulator will appear here."
            />
          ) : (
            <div className="divide-y divide-border/70">
              {recentMessages.map((message: Doc<"messages">) => (
                <div
                  key={message._id}
                  className="flex items-start gap-4 py-4 first:pt-0 last:pb-0"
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
