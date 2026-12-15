"use client";
export const dynamic = 'force-dynamic';

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, useEffect } from "react";
import { ArrowLeft, Save, Play, Pause } from "lucide-react";
import { api } from "@/lib/api-client";

interface Automation {
  id: string;
  name: string;
  description: string | null;
  trigger: string;
  actions: string[];
  isActive: boolean;
  isPaused: boolean;
  timezone: string;
  maxRetries: number;
  scheduleCron: string | null;
  lastRunAt: string | null;
  createdAt: string;
  updatedAt: string;
  runs: { id: string; status: string; createdAt: string; error: string | null; attempts: number }[];
}

export default function EditAutomationPage() {
  const params = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [automation, setAutomation] = useState<Automation | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ automation: Automation }>(`/api/automations/${params.id}`)
      .then((data) => setAutomation(data.automation))
      .catch((err) => setError(err.message || "Failed to load automation"))
      .finally(() => setLoading(false));
  }, [params.id]);

  const [form, setForm] = useState({
    name: "",
    description: "",
    trigger: "lead_created",
    actions: ["send_notification"] as string[],
    isActive: true,
    timezone: "UTC",
    scheduleCron: "",
    maxRetries: 3,
  });

  useEffect(() => {
    if (automation) {
      setForm({
        name: automation.name,
        description: automation.description || "",
        trigger: automation.trigger,
        actions: automation.actions as string[],
        isActive: automation.isActive && !automation.isPaused,
        timezone: automation.timezone,
        scheduleCron: automation.scheduleCron || "",
        maxRetries: automation.maxRetries,
      });
    }
  }, [automation]);

  const update = (key: keyof typeof form, value: string | string[] | boolean | number) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!automation) return;
    setSaving(true);
    setError("");
    try {
      await api(`/api/automations/${automation.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: form.name,
          description: form.description,
          trigger: form.trigger,
          actions: form.actions,
          timezone: form.timezone,
          scheduleCron: form.scheduleCron || null,
          isActive: form.isActive,
          isPaused: !form.isActive,
          maxRetries: form.maxRetries,
        }),
      });
      window.location.href = "/dashboard/automations";
    } catch (err: any) {
      setError(err.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handlePauseResume = async () => {
    if (!automation) return;
    try {
      await api(`/api/automations/${automation.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isPaused: !automation.isPaused, isActive: !automation.isPaused }),
      });
      setAutomation((prev) => prev ? { ...prev, isPaused: !prev.isPaused, isActive: !prev.isPaused } : null);
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Link href="/dashboard/automations" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to Automations
        </Link>
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <Link href="/dashboard/automations" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to Automations
        </Link>
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      </div>
    );
  }

  if (!automation) {
    return (
      <div className="space-y-6">
        <Link href="/dashboard/automations" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to Automations
        </Link>
        <div className="rounded-lg border border-input bg-card p-6">
          <h3 className="font-semibold mb-2">Automation not found</h3>
          <p className="text-muted-foreground">The automation you're looking for doesn't exist or you don't have access to it.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard/automations"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Automations
        </Link>
        <div className="flex items-center gap-2">
          <button
            onClick={handlePauseResume}
            className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent/50 px-4 py-2"
          >
            {automation.isPaused ? <Play className="h-4 w-4 mr-2" /> : <Pause className="h-4 w-4 mr-2" />}
            {automation.isPaused ? "Resume" : "Pause"}
          </button>
          <button
            onClick={() => window.location.href = `/dashboard/automations/${automation.id}/test`}
            className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent/50 px-4 py-2"
          >
            Test Run
          </button>
        </div>
      </div>

      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">Edit Automation</h1>
        <p className="text-base text-muted-foreground mt-2">{automation.name}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="border border-input bg-card rounded-3xl shadow-sm p-6 space-y-5 max-w-2xl"
      >
        {error && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        {/* Automation name */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Automation name</label>
          <input
            required
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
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

        {/* Timezone & Schedule */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Timezone</label>
            <select
              value={form.timezone}
              onChange={(e) => update("timezone", e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="UTC">UTC</option>
              <option value="America/New_York">Eastern Time</option>
              <option value="America/Los_Angeles">Pacific Time</option>
              <option value="Europe/London">London</option>
              <option value="Asia/Tokyo">Tokyo</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Max retries</label>
            <input
              type="number"
              min={0}
              max={10}
              value={form.maxRetries}
              onChange={(e) => update("maxRetries", parseInt(e.target.value) || 3)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>

        {/* Run history summary */}
        {automation.runs.length > 0 && (
          <div className="pt-4 border-t border-input">
            <h3 className="font-medium text-foreground mb-2">Recent runs</h3>
            <div className="text-xs text-muted-foreground">
              {automation.runs.slice(0, 5).map((run) => (
                <div key={run.id} className="flex justify-between py-1 border-b border-input/50 last:border-b-0">
                  <span>{new Date(run.createdAt).toLocaleString()}</span>
                  <span className={run.status === "completed" ? "text-success" : run.status === "failed" ? "text-destructive" : "text-warning"}>
                    {run.status} {run.attempts > 1 && `(attempt ${run.attempts})`}
                    {run.error && ` - ${run.error.slice(0, 50)}`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Changes"}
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