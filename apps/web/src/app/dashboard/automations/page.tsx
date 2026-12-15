"use client";
export const dynamic = 'force-dynamic';
import Link from "next/link";
import { useState, useEffect } from "react";
import { Settings, Play, Pause, Trash2, Edit, Zap, ExternalLink } from "lucide-react";
import { api } from "@/lib/api-client";

interface Automation {
  id: string;
  name: string;
  description: string | null;
  trigger: { type: string; name: string };
  actions: { type: string; name: string }[];
  isActive: boolean;
  lastRun: string | null;
  createdAt: string;
  _count: { runs: number; failures: number };
}

const TRIGGER_LABELS: Record<string, string> = {
  lead_created: "New lead created",
  lead_status_changed: "Lead status changed",
  deal_created: "Deal created",
  deal_stage_changed: "Deal stage changed",
  contact_created: "Contact created",
  message_received: "New conversation message",
  schedule: "Scheduled time",
  webhook: "Webhook received",
};

const ACTION_LABELS: Record<string, string> = {
  send_email: "Send email",
  create_task: "Create task",
  send_notification: "Send notification",
  update_lead: "Update lead",
  create_lead: "Create lead",
  close_deal: "Close deal",
  add_tag: "Add tag",
  custom_webhook: "Call webhook",
  ai_reply: "AI auto-reply",
};

export default function AutomationsPage() {
  const [automations, setAutomations] = useState<Automation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ automations: Automation[] }>("/api/automations?pageSize=100&sort=-createdAt")
      .then((data) => setAutomations(data.automations))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.05] max-w-3xl">
            Automate Your{" "}
            <span className="bg-brand-gradient bg-clip-text text-transparent">
              Workflow.
            </span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mt-4">
            Automate repetitive tasks and workflows
          </p>
        </div>
        <Link href="/dashboard/automations/new" className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-lg hover:-translate-y-1 px-6 py-2.5 shadow-sm">
          <Zap className="h-4 w-4 mr-2" />
          Create Automation
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-foreground">
            {automations.filter((a) => a.isActive).length}
          </div>
          <p className="text-xs text-muted-foreground">Active Automations</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-foreground">
            {automations.length}
          </div>
          <p className="text-xs text-muted-foreground">Total Automations</p>
        </div>
      </div>

      <div className="border border-input bg-card rounded-3xl shadow-sm">
        <div className="p-6 border-b border-input">
          <h2 className="text-lg font-semibold text-foreground">Your Automations</h2>
          <p className="text-xs text-muted-foreground">Manage your automated workflows</p>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
            </div>
          ) : automations.length === 0 ? (
            <div className="text-center py-12">
              <Zap className="h-12 w-12 text-muted-foreground MX-auto mb-4" />
              <h3 className="font-semibold mb-2">No automations yet</h3>
              <p className="text-muted-foreground mb-4">
                Create workflows to automate your sales processes
              </p>
              <Link
                href="/dashboard/automations/new"
                className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2"
              >
                Create First Automation
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {automations.map((automation) => (
                <div
                  key={automation.id}
                  className="border border-input rounded-lg p-4 hover:bg-accent/30 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {automation.isActive ? (
                          <Play className="h-4 w-4 text-success" />
                        ) : (
                          <Pause className="h-4 w-4 text-muted-foreground" />
                        )}
                        <h3 className="font-semibold text-foreground">{automation.name}</h3>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        <p>
                          <strong>Trigger:</strong>{" "}
                          {automation.trigger.name || TRIGGER_LABELS[automation.trigger.type] || automation.trigger.type}
                        </p>
                        <p>
                          <strong>Actions:</strong>{" "}
                          {automation.actions.map((a) => ACTION_LABELS[a.type] || a.name).join(", ")}
                        </p>
                        {automation.lastRun && (
                          <p className="text-xs">
                            Last run: {new Date(automation.lastRun).toLocaleString()}
                          </p>
                        )}
                        <p className="text-xs">
                          {automation._count.runs} executions, {automation._count.failures} failures
                        </p>
                      </div>
                    </div>
                    <Link
                      href={`/dashboard/automations/${automation.id}`}
                      className="inline-flex h-9 items-center justify-center rounded-md text-sm font-medium opacity-60 hover:opacity-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent/50 px-3 py-1"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}