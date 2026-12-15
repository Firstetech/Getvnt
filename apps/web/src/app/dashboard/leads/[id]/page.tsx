"use client";
export const dynamic = 'force-dynamic';

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Mail, Building2, Gauge, Radio, Phone } from "lucide-react";
import { api, formatDateTime, titleCase } from "@/lib/api-client";

interface LeadDetail {
  id: string;
  fullName: string;
  email: string;
  company: string | null;
  phone: string | null;
  jobTitle: string | null;
  leadSource: string;
  leadStatus: string;
  leadScore: number;
  qualificationCategory: string;
  value: number;
  currency: string;
  notes: string | null;
  tags: string[];
  createdAt: string;
  owner: { firstName: string | null; lastName: string | null } | null;
  activities: { id: string; type: string; subject: string; description: string | null; createdAt: string }[];
  tasks: { id: string; title: string; dueDate: string | null; status: string; priority: string }[];
  deals: { id: string; name: string; value: number; stage: { name: string } | null }[];
  conversations: { id: string; channel: string; status: string; lastMessageAt: string | null }[];
}

const STATUSES = ["new", "contacted", "qualified", "proposal", "converted", "lost"];

export default function LeadDetailPage() {
  const params = useParams<{ id: string }>();
  const [lead, setLead] = useState<LeadDetail | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const data = await api<{ lead: LeadDetail }>(`/api/leads/${params.id}`);
      setLead(data.lead);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load lead");
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const changeStatus = async (status: string) => {
    setSaving(true);
    setError("");
    try {
      await api(`/api/leads/${params.id}`, { method: "PATCH", body: JSON.stringify({ leadStatus: status }) });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status");
    } finally {
      setSaving(false);
    }
  };

  if (error) {
    return (
      <div className="space-y-6">
        <Link href="/dashboard/leads" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to Leads
        </Link>
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>
      </div>
    );
  }

  if (!lead) {
    return <div className="text-center py-16 text-muted-foreground">Loading lead…</div>;
  }

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/leads"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Leads
      </Link>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">{lead.fullName}</h1>
          <p className="text-base text-muted-foreground mt-1">{lead.company ?? "No company"} · {titleCase(lead.leadSource)}</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={lead.leadStatus}
            onChange={(e) => void changeStatus(e.target.value)}
            disabled={saving}
            className="rounded-lg border border-input bg-background px-3 py-2 text-sm capitalize"
            aria-label="Lead status"
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>{titleCase(status)}</option>
            ))}
          </select>
          <span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium bg-primary/10 text-primary capitalize">
            {titleCase(lead.leadStatus)}
          </span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Email", value: lead.email, Icon: Mail },
          { label: "Phone", value: lead.phone ?? "—", Icon: Phone },
          { label: "AI Score", value: `${lead.leadScore}/100 · ${titleCase(lead.qualificationCategory)}`, Icon: Gauge },
          { label: "Deal value", value: `${lead.currency} ${Number(lead.value || 0).toLocaleString()}`, Icon: Building2 },
        ].map((item) => (
          <div key={item.label} className="border border-input bg-card rounded-3xl shadow-sm p-6">
            <item.Icon className="h-5 w-5 text-primary mb-3" />
            <div className="text-lg font-bold text-foreground truncate">{item.value}</div>
            <p className="text-xs text-muted-foreground mt-1">{item.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="border border-input bg-card rounded-3xl shadow-sm p-6 lg:col-span-2">
          <h2 className="text-lg font-semibold mb-4">Activity timeline</h2>
          <div className="space-y-4">
            {lead.activities.length === 0 && <p className="text-sm text-muted-foreground">No activity logged yet.</p>}
            {lead.activities.map((activity) => (
              <div key={activity.id} className="border-l-2 border-primary/30 pl-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-primary">{titleCase(activity.type)}</span>
                  <span className="text-xs text-muted-foreground">{formatDateTime(activity.createdAt)}</span>
                </div>
                <p className="text-sm font-medium text-foreground">{activity.subject}</p>
                {activity.description && <p className="text-sm text-muted-foreground">{activity.description}</p>}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="border border-input bg-card rounded-3xl shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-3">Open tasks</h2>
            {lead.tasks.length === 0 && <p className="text-sm text-muted-foreground">No tasks.</p>}
            <div className="space-y-3">
              {lead.tasks.filter((t) => t.status !== "completed").slice(0, 5).map((task) => (
                <div key={task.id} className="text-sm">
                  <p className="font-medium text-foreground">{task.title}</p>
                  <p className="text-xs text-muted-foreground">{task.dueDate ? formatDateTime(task.dueDate) : "No due date"} · {titleCase(task.priority)}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="border border-input bg-card rounded-3xl shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-3">Deals</h2>
            {lead.deals.length === 0 && <p className="text-sm text-muted-foreground">No deals yet.</p>}
            <div className="space-y-3">
              {lead.deals.map((deal) => (
                <Link key={deal.id} href={`/dashboard/deals/${deal.id}`} className="block text-sm hover:text-primary">
                  <p className="font-medium">{deal.name}</p>
                  <p className="text-xs text-muted-foreground">{deal.stage?.name ?? "No stage"} · {lead.currency} {Number(deal.value).toLocaleString()}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {lead.notes && (
        <div className="border border-input bg-card rounded-3xl shadow-sm p-6">
          <h2 className="text-lg font-semibold mb-2">Notes</h2>
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{lead.notes}</p>
        </div>
      )}
    </div>
  );
}
