"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Edit, Save, X } from "lucide-react";
import { useAuthenticatedUser } from "@/components/use-authenticated-user";
import type { Id } from "@/convex/_generated/dataModel";
import { EmptyState, PageLoading } from "@/components/page-status";
import { ConfirmationDialog } from "@/components/confirmation-dialog";
import { AuthenticatedPage } from "@/components/authenticated-page";

export default function TemplatesPage() {
  return (
    <AuthenticatedPage>
      <TemplatesContent />
    </AuthenticatedPage>
  );
}

function TemplatesContent() {
  const { user, isAuthenticated, isLoading } = useAuthenticatedUser();
  const canLoadAccountData =
    isAuthenticated && user !== undefined && user !== null;
  const templates = useQuery(
    api.templates.list,
    canLoadAccountData ? {} : "skip"
  );
  const createTemplate = useMutation(api.templates.create);
  const updateTemplate = useMutation(api.templates.update);
  const removeTemplate = useMutation(api.templates.remove);
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "active" | "inactive">("all");
  const [previewName, setPreviewName] = useState("Alex");
  const [previewDate, setPreviewDate] = useState("2026-12-11");
  const [previewTime, setPreviewTime] = useState("10:00 AM");
  const [templateToDelete, setTemplateToDelete] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    triggerKeyword: "",
    replyText: "",
    active: true,
  });

  if (isLoading) {
    return <PageLoading label="Loading templates..." />;
  }

  if (!isAuthenticated || user === null) {
    return null;
  }
  if (templates === undefined) {
    return <PageLoading label="Loading templates..." />;
  }
  const filteredTemplates = templates.filter((template) => {
    const matchesSearch = `${template.name} ${template.triggerKeyword}`
      .toLowerCase()
      .includes(search.trim().toLowerCase());
    const matchesStatus =
      activeFilter === "all" ||
      (activeFilter === "active" && template.active) ||
      (activeFilter === "inactive" && !template.active);
    return matchesSearch && matchesStatus;
  });

  const handleCreate = async () => {
    const normalized = {
      name: formData.name.trim(),
      triggerKeyword: formData.triggerKeyword.trim(),
      replyText: formData.replyText.trim(),
      active: formData.active,
    };
    if (!normalized.name || !normalized.triggerKeyword || !normalized.replyText) {
      setNotice({ message: "Name, trigger keyword, and reply text are required.", tone: "error" });
      return;
    }
    setIsSaving(true);
    setNotice(null);
    try {
      await createTemplate(normalized);
      setFormData({ name: "", triggerKeyword: "", replyText: "", active: true });
      setIsCreating(false);
      setNotice({ message: "Template created successfully.", tone: "success" });
    } catch (error) {
      console.error("Error creating template:", error);
      setNotice({
        message: error instanceof Error ? error.message : "Failed to create template.",
        tone: "error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdate = async (id: Id<"templates">) => {
    setIsSaving(true);
    setNotice(null);
    try {
      await updateTemplate({
        templateId: id,
        name: formData.name.trim(),
        triggerKeyword: formData.triggerKeyword.trim(),
        replyText: formData.replyText.trim(),
        active: formData.active,
      });
      setEditingId(null);
      setFormData({ name: "", triggerKeyword: "", replyText: "", active: true });
      setNotice({ message: "Template updated successfully.", tone: "success" });
    } catch (error) {
      setNotice({
        message: error instanceof Error ? error.message : "Failed to update template.",
        tone: "error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setNotice(null);
    try {
      await removeTemplate({ templateId: id as Id<"templates"> });
      setNotice({ message: "Template deleted successfully.", tone: "success" });
    } catch (error) {
      setNotice({
        message: error instanceof Error ? error.message : "Failed to delete template.",
        tone: "error",
      });
    }
    setTemplateToDelete(null);
  };

  const startEdit = (template: any) => {
    setEditingId(template._id);
    setFormData({
      name: template.name,
      triggerKeyword: template.triggerKeyword,
      replyText: template.replyText,
      active: template.active,
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <ConfirmationDialog
        open={templateToDelete !== null}
        title="Delete template?"
        description="This template will be permanently removed."
        confirmLabel="Delete template"
        destructive
        onCancel={() => setTemplateToDelete(null)}
        onConfirm={() => {
          if (templateToDelete) void handleDelete(templateToDelete);
        }}
      />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Saved replies</h1>
          <p className="mt-1 text-sm text-muted-foreground">Create replies for common questions and choose when to use them.</p>
        </div>
        <Button onClick={() => setIsCreating(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New reply
        </Button>
      </div>

      {notice && (
        <p
          role={notice.tone === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`rounded-md border px-3 py-2 text-sm ${
            notice.tone === "error"
              ? "border-destructive/30 bg-destructive/5 text-destructive"
              : "border-border bg-muted/50 text-foreground"
          }`}
        >
          {notice.message}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <Input
          aria-label="Search templates"
          placeholder="Search by name or trigger keyword"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <div className="flex rounded-md border border-input p-1" role="group" aria-label="Filter templates">
          {(["all", "active", "inactive"] as const).map((filter) => (
            <Button
              key={filter}
              type="button"
              size="sm"
              variant={activeFilter === filter ? "secondary" : "ghost"}
              aria-pressed={activeFilter === filter}
              onClick={() => setActiveFilter(filter)}
            >
              {filter[0].toUpperCase() + filter.slice(1)}
            </Button>
          ))}
        </div>
      </div>

      {/* Create Form */}
      {isCreating && (
        <Card>
          <CardHeader>
            <CardTitle>Create New Template</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Welcome Message"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="trigger">Trigger Keyword</Label>
              <Input
                id="trigger"
                value={formData.triggerKeyword}
                onChange={(e) => setFormData({ ...formData, triggerKeyword: e.target.value })}
                placeholder="e.g., hello"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reply">Reply Text</Label>
              <Textarea
                id="reply"
                value={formData.replyText}
                onChange={(e) => setFormData({ ...formData, replyText: e.target.value })}
                placeholder="e.g., Hello {Name}! How can we help you today?"
                rows={4}
              />
              <p className="text-xs text-muted-foreground">
                Use placeholders: {"{Name}"}, {"{Date}"}, {"{Time}"}
              </p>
              <div className="rounded-md border border-border bg-muted/30 p-3">
                <p className="mb-2 text-xs font-medium text-muted-foreground">Live preview</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  <Input
                    aria-label="Preview name"
                    value={previewName}
                    onChange={(event) => setPreviewName(event.target.value)}
                    placeholder="Name"
                  />
                  <Input
                    aria-label="Preview date"
                    value={previewDate}
                    onChange={(event) => setPreviewDate(event.target.value)}
                    placeholder="Date"
                  />
                  <Input
                    aria-label="Preview time"
                    value={previewTime}
                    onChange={(event) => setPreviewTime(event.target.value)}
                    placeholder="Time"
                  />
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm">
                  {formData.replyText
                    .replace(/\{Name\}/gi, previewName || "Name")
                    .replace(/\{Date\}/gi, previewDate || "Date")
                    .replace(/\{Time\}/gi, previewTime || "Time") || "Your reply preview will appear here."}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="active"
                checked={formData.active}
                onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                className="rounded border-input accent-primary"
              />
              <Label htmlFor="active">Active</Label>
            </div>
            <div className="flex gap-2 pt-2">
              <Button onClick={handleCreate} disabled={isSaving}>
                {isSaving ? "Creating..." : "Create"}
              </Button>
              <Button variant="outline" onClick={() => setIsCreating(false)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Templates List */}
      <div className="grid gap-4">
        {templates.length === 0 ? (
          <EmptyState
            title="No templates yet"
            description="Create a template to send a consistent reply when a trigger keyword is matched."
          />
        ) : filteredTemplates.length === 0 ? (
          <EmptyState
            title="No matching templates"
            description="Try a different search or status filter."
          />
        ) : (
          filteredTemplates.map((template: any) => (
            <Card key={template._id}>
              <CardContent className="p-6">
                {editingId === template._id ? (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor={`edit-name-${template._id}`}>Name</Label>
                      <Input
                        id={`edit-name-${template._id}`}
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`edit-trigger-${template._id}`}>Trigger Keyword</Label>
                      <Input
                        id={`edit-trigger-${template._id}`}
                        value={formData.triggerKeyword}
                        onChange={(e) => setFormData({ ...formData, triggerKeyword: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`edit-reply-${template._id}`}>Reply Text</Label>
                      <Textarea
                        id={`edit-reply-${template._id}`}
                        value={formData.replyText}
                        onChange={(e) => setFormData({ ...formData, replyText: e.target.value })}
                        rows={4}
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="checkbox"
                        id={`edit-active-${template._id}`}
                        checked={formData.active}
                        onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                        className="rounded border-input accent-primary"
                      />
                      <Label htmlFor={`edit-active-${template._id}`}>Active</Label>
                    </div>
                    <div className="flex gap-2 pt-2">
                      <Button
                        onClick={() => handleUpdate(template._id)}
                        disabled={isSaving}
                      >
                        <Save className="mr-2 h-4 w-4" />
                        {isSaving ? "Saving..." : "Save"}
                      </Button>
                      <Button variant="outline" onClick={() => setEditingId(null)}>
                        <X className="mr-2 h-4 w-4" />
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <h3 className="font-semibold">{template.name}</h3>
                        <Badge variant={template.active ? "default" : "secondary"}>
                          {template.active ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        <span className="font-medium">Trigger:</span> {template.triggerKeyword}
                      </p>
                      <p className="text-sm">{template.replyText}</p>
                    </div>
                    <div className="flex space-x-2 ml-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => startEdit(template)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setTemplateToDelete(template._id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
