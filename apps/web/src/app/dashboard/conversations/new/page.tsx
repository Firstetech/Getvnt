"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, MessageCircle } from "lucide-react";

export const dynamic = "force-dynamic";

const CHANNELS = ["email", "whatsapp", "sms", "instagram", "website"] as const;

export default function NewConversationPage() {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [channel, setChannel] = useState<(typeof CHANNELS)[number]>("website");
  const [subject, setSubject] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, subject: subject.trim() || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not start the conversation.");
      window.location.href = "/dashboard/conversations";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the conversation.");
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/conversations"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Messages
      </Link>

      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">New conversation</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Start a thread and assign it to your team.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="max-w-xl space-y-5 rounded-2xl border border-input bg-card p-6 shadow-sm"
      >
        <div className="space-y-1.5">
          <label htmlFor="channel" className="text-sm font-medium">Channel</label>
          <select
            id="channel"
            value={channel}
            onChange={(e) => setChannel(e.target.value as (typeof CHANNELS)[number])}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {CHANNELS.map((c) => (
              <option key={c} value={c} className="capitalize">{c}</option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="subject" className="text-sm font-medium">Subject <span className="text-muted-foreground">(optional)</span></label>
          <input
            id="subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="What is this conversation about?"
            maxLength={200}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        {error && <p className="text-sm text-destructive" role="alert">{error}</p>}

        <div className="flex items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            <MessageCircle className="h-4 w-4" />
            {saving ? "Starting..." : "Start conversation"}
          </button>
          <Link
            href="/dashboard/conversations"
            className="inline-flex items-center rounded-lg border border-input bg-background px-6 py-2.5 text-sm font-semibold hover:bg-accent/50"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
