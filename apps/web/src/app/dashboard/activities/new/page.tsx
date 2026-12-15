"use client";
export const dynamic = 'force-dynamic';

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, CalendarPlus } from "lucide-react";

export default function NewActivityPage() {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    type: "call",
    subject: "",
    relatedTo: "",
    dueDate: "",
    notes: "",
  });

  const update = (key: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    window.location.href = "/dashboard/activities";
  };

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/activities"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Activities
      </Link>

      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">New Activity</h1>
        <p className="text-base text-muted-foreground mt-2">Log a call, meeting, task or email.</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="border border-input bg-card rounded-3xl shadow-sm p-6 space-y-5 max-w-2xl"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Type</label>
            <select
              value={form.type}
              onChange={(e) => update("type", e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="call">Call</option>
              <option value="meeting">Meeting</option>
              <option value="task">Task</option>
              <option value="email">Email</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Due date</label>
            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => update("dueDate", e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-sm font-medium">Subject</label>
            <input
              required
              value={form.subject}
              onChange={(e) => update("subject", e.target.value)}
              placeholder="Follow-up call with Acme Corp"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-sm font-medium">Related to</label>
            <input
              value={form.relatedTo}
              onChange={(e) => update("relatedTo", e.target.value)}
              placeholder="Contact or company"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-sm font-medium">Notes</label>
            <textarea
              rows={4}
              value={form.notes}
              onChange={(e) => update("notes", e.target.value)}
              placeholder="Add any details..."
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            <CalendarPlus className="h-4 w-4" />
            {saving ? "Saving..." : "Create Activity"}
          </button>
          <Link
            href="/dashboard/activities"
            className="inline-flex items-center justify-center rounded-lg border border-input bg-background px-6 py-2.5 text-sm font-semibold hover:bg-accent/50"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
