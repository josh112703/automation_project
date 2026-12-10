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

export default function TemplatesPage() {
  const { user, isAuthenticated, isLoading } = useAuthenticatedUser();
  const templates = useQuery(api.templates.list, isAuthenticated ? {} : "skip");
  const createTemplate = useMutation(api.templates.create);
  const updateTemplate = useMutation(api.templates.update);
  const removeTemplate = useMutation(api.templates.remove);
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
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
    if (confirm("Are you sure you want to delete this template?")) {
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
    }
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Message Templates</h1>
        <Button onClick={() => setIsCreating(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Template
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
        ) : (
          templates.map((template: any) => (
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
                        onClick={() => handleDelete(template._id)}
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
