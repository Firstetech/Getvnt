"use client";
export const dynamic = 'force-dynamic';

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Zap, Play, Pause } from "lucide-react";
import { api } from "@/lib/api-client";

interface Template {
  key: string;
  name: string;
  description: string;
  trigger: string;
  actions: string[];
  category: string;
}

const TEMPLATES: Template[] = [
  { key: "lead_notification", name: "New Lead Notification", description: "Send notification when a new lead is created", trigger: "lead_created", actions: ["send_notification"], category: "Lead Management" },
  { key: "hot_lead_assignment", name: "Hot Lead Assignment", description: "Assign hot leads to senior reps automatically", trigger: "lead_score", actions: ["assign_task", "send_notification"], category: "Assignment" },
  { key: "followup_reminder", name: "Follow-up Reminder", description: "Create follow-up tasks for unassigned leads", trigger: "no_activity", actions: ["create_task"], category: "Engagement" },
  { key: "deal_stage_change", name: "Deal Stage Change", description: "Notify team when deal moves stages", trigger: "deal_stage_changed", actions: ["send_notification", "log_activity"], category: "Deals" },
  { key: "deal_won", name: "Deal Won Celebration", description: "Celebrate won deals with notifications", trigger: "deal_won", actions: ["send_notification", "log_activity"], category: "Deals" },
  { key: "daily_summary", name: "Daily Summary", description: "Send daily activity summary", trigger: "schedule", actions: ["send_email"], category: "Reporting" },
  { key: "webhook_receiver", name: "Webhook Receiver", description: "Process webhook events from external systems", trigger: "webhook", actions: ["update_record", "log_activity"], category: "Integration" },
  { key: "ai_reply", name: "AI Auto-reply", description: "Auto-reply to incoming messages with AI", trigger: "message_received", actions: ["ai_reply", "log_activity"], category: "Messaging" },
  { key: "contact_sync", name: "Contact Sync", description: "Sync contacts from connected integrations", trigger: "schedule", actions: ["sync_contacts"], category: "Integration" },
  { key: "lead_nurture", name: "Lead Nurture Campaign", description: "Automated email sequence for warm leads", trigger: "lead_status_changed", actions: ["send_email_series"], category: "Marketing" },
  { key: "task_reminder", name: "Task Reminder", description: "Remind users of overdue tasks", trigger: "schedule", actions: ["send_reminder", "create_notification"], category: "Productivity" },
  { key: "monthly_report", name: "Monthly Report", description: "Generate monthly performance report", trigger: "schedule", actions: ["generate_report", "send_email"], category: "Reporting" },
  { key: "subscription_renewal", name: "Subscription Renewal", description: "Alert about upcoming renewals", trigger: "subscription_near_renewal", actions: ["send_notification", "log_activity"], category: "Billing" },
  { key: "chat_transfer", name: "Chat Transfer", description: "Transfer chats to human agent when needed", trigger: "conversation_escalation", actions: ["transfer_chat", "send_notification"], category: "Messaging" },
  { key: "data_enrichment", name: "Data Enrichment", description: "Enrich lead data from external sources", trigger: "lead_created", actions: ["enrich_data", "update_lead"], category: "Data" },
];

export default function NewAutomationPage() {
  const [saving, setSaving] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [useTemplate, setUseTemplate] = useState(false);
  const [form, setForm] = useState({
    name: "",
    templateKey: "",
    description: "",
    trigger: "lead_created",
    actions: ["send_notification"] as string[],
    isActive: true,
    timezone: "UTC",
  });

  const update = (key: keyof typeof form, value: string | string[] | boolean) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const selectTemplate = (template: Template) => {
    setSelectedTemplate(template);
    setForm({
      name: template.name,
      templateKey: template.key,
      description: template.description,
      trigger: template.trigger,
      actions: template.actions,
      isActive: true,
      timezone: "UTC",
    });
    setUseTemplate(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api("/api/automations", {
        method: "POST",
        body: JSON.stringify({
          ...(useTemplate ? { templateKey: form.templateKey } : { trigger: form.trigger, actions: form.actions }),
          name: form.name,
          description: form.description,
          timezone: form.timezone,
          isActive: form.isActive,
        }),
      });
      window.location.href = "/dashboard/automations";
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/automations"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Automations
      </Link>

      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">Create Automation</h1>
        <p className="text-base text-muted-foreground mt-2">
          {useTemplate
            ? `Template: ${selectedTemplate?.name}`
            : "Define a trigger and the actions that should follow."}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="border border-input bg-card rounded-3xl shadow-sm p-6 space-y-5 max-w-2xl"
      >
        {/* Template selector */}
        {!useTemplate && (
          <div className="space-y-3">
            <label className="text-sm font-medium">Choose a template</label>
            <div className="grid gap-2">
              {TEMPLATES.map((template) => (
                <button
                  key={template.key}
                  type="button"
                  onClick={() => selectTemplate(template)}
                  className="text-left p-3 border border-input rounded-lg hover:bg-accent/30 transition-colors"
                >
                  <div className="font-medium text-foreground">{template.name}</div>
                  <div className="text-xs text-muted-foreground">{template.description}</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Category: {template.category}
                  </div>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setUseTemplate(!useTemplate)}
              className="text-sm text-primary hover:underline"
            >
              {useTemplate ? "Use custom automation" : "Browse all templates"}
            </button>
          </div>
        )}

        {useTemplate && (
          <>
            {/* Automation name */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Automation name</label>
              <input
                required
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="New Lead Notification"
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Description</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
                placeholder="What does this automation do?"
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            {/* Trigger */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Trigger</label>
              <select
                value={form.trigger}
                onChange={(e) => update("trigger", e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="lead_created">Lead created</option>
                <option value="lead_status_changed">Lead status changed</option>
                <option value="deal_created">Deal created</option>
                <option value="deal_stage_changed">Deal stage changed</option>
                <option value="contact_created">Contact created</option>
                <option value="message_received">New message received</option>
                <option value="schedule">Scheduled time</option>
                <option value="webhook">Webhook received</option>
              </select>
            </div>

            {/* Actions */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Actions</label>
              <div className="flex flex-wrap gap-2">
                {["send_notification", "send_email", "create_task", "assign_lead", "update_lead", "close_deal", "add_tag", "call_webhook", "ai_reply", "log_activity"].map((action) => (
                  <label key={action} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.actions.includes(action)}
                      onChange={(e) => {
                        const newActions = e.target.checked
                          ? [...form.actions, action]
                          : form.actions.filter((a) => a !== action);
                        update("actions", newActions);
                      }}
                      className="h-4 w-4 rounded border border-input"
                    />
                    <span className="text-sm text-foreground capitalize">{action.replace("_", " ")}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Timezone */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Timezone</label>
              <select
                value={form.timezone}
                onChange={(e) => update("timezone", e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="UTC">UTC</option>
                <option value="America/New_York">Eastern Time</option>
                <option value="America/Chicago">Central Time</option>
                <option value="America/Denver">Mountain Time</option>
                <option value="America/Los_Angeles">Pacific Time</option>
                <option value="Europe/London">London</option>
                <option value="Europe/Paris">Paris</option>
                <option value="Asia/Tokyo">Tokyo</option>
              </select>
            </div>

            {/* Active toggle */}
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => update("isActive", e.target.checked)}
                className="h-4 w-4 rounded border border-input"
              />
              {form.isActive ? (
                <>
                  <Play className="h-4 w-4 text-success" />
                  <span>Automation is active</span>
                </>
              ) : (
                <>
                  <Pause className="h-4 w-4 text-muted-foreground" />
                  <span>Automation is paused</span>
                </>
              )}
            </label>
          </>
        )}

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            <Zap className="h-4 w-4" />
            {saving ? "Creating..." : "Create Automation"}
          </button>
          <Link
            href="/dashboard/automations"
            className="inline-flex items-center justify-center rounded-lg border border-input bg-background px-6 py-2.5 text-sm font-semibold hover:bg-accent/50"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}