"use client";

import { useState, useEffect, useRef } from "react";
import { api } from "@/lib/api-client";
import Link from "next/link";

interface AssistedAccessSession {
  id: string;
  clientTenantId: string;
  staffId: string;
  requestId: string;
  clientEmail: string;
  staffName: string;
  reason: string;
  grantedAt: string;
  expiresAt: string;
  status: "active" | "expired" | "revoked";
  clientCanRevoke: boolean;
}

interface CreateAccessRequestForm {
  clientId: string;
  reason: string;
}

export default function AssistedAccessTable() {
  const [sessions, setSessions] = useState<AssistedAccessSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<CreateAccessRequestForm>({ clientId: "", reason: "" });
  const [showCreateForm, setShowCreateForm] = useState(false);
  const tableRef = useRef<HTMLTableElement>(null);

  const loadSessions = async () => {
    setLoading(true);
    try {
      const data = await api<{ sessions: AssistedAccessSession[] }>("/api/platform/assisted-access");
      setSessions(data.sessions);
    } catch (err) {
      console.error("Failed to load assisted access sessions:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handleRevokeSession = async (sessionId: string) => {
    if (!window.confirm("Are you sure you want to revoke this assisted access session?")) return;
    try {
      await api(`/api/platform/assisted-access/${sessionId}/revoke`, {
        method: "POST",
      });
      loadSessions();
    } catch (err) {
      console.error("Failed to revoke session:", err);
    }
  };

  const handleExpireSession = async (sessionId: string) => {
    if (!window.confirm("Are you sure you want to expire this session?")) return;
    try {
      await api(`/api/platform/assisted-access/${sessionId}/expire`, {
        method: "POST",
      });
      loadSessions();
    } catch (err) {
      console.error("Failed to expire session:", err);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto my-4" />
        <p className="text-muted-foreground">Loading assisted access sessions...</p>
      </div>
    );
  }

  return (
    <div className="border rounded-lg p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-foreground">
          Assisted Access Sessions <Link href="/platform/assisted-access/new" className="text-primary hover underline">New Request</Link>
        </h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Active: {sessions.filter(s => s.status === "active").length}</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full rounded-lg border border-input">
          <thead>
            <tr>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Client</th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Staff</th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Reason</th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Granted At</th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Expires At</th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Status</th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((session) => (
              <tr key={session.id} className="border-b transition-colors hover:bg-accent/30">
                <td className="p-3 font-medium text-primary">
                  {session.clientEmail}
                </td>
                <td className="p-3">
                  <span className="text-sm text-muted-foreground">{session.staffName}</span>
                </td>
                <td className="p-3">
                  <span className="text-sm text-muted-foreground">{session.reason}</span>
                </td>
                <td className="p-3">
                  <span className="text-sm">{new Date(session.grantedAt).toLocaleString()}</span>
                </td>
                <td className="p-3">
                  <span className="text-sm">{new Date(session.expiresAt).toLocaleString()}</span>
                </td>
                <td className="p-3">
                  <span className={`inline-flex items-center rounded px-2 py-1 text-xs font-medium ${
                    session.status === "active" ? "bg-success/15 text-success" :
                    session.status === "expired" ? "bg-error/15 text-error" :
                    "bg-warning/15 text-warning"
                  }`}>
                    {session.status}
                  </span>
                </td>
                <td className="p-3">
                  <div className="flex gap-2">
                    {session.status === "active" && session.clientCanRevoke && (
                      <button
                        onClick={() => handleRevokeSession(session.id)}
                        className="text-xs text-error hover underline"
                        aria-label="Revoke session"
                      >
                        Revoke
                      </button>
                    )}
                    {session.status === "active" && (
                      <button
                        onClick={() => handleExpireSession(session.id)}
                        className="text-xs text-warning hover underline"
                        aria-label="Expire session"
                      >
                        Expire
                      </button>
                    )}
                    <button
                      onClick={() => window.open(`/platform/assisted-access/${session.id}`, "_blank")}
                      className="text-xs text-primary hover underline"
                      aria-label="View details"
                    >
                      Details
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {sessions.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground">
                  <p>No active assisted access sessions</p>
                  <p className="mt-2">Submit a new access request from the platform dashboard</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Create new request form */}
      {showCreateForm && (
        <div className="mt-4 p-4 border rounded-lg bg-primary/5 border-primary">
          <h3 className="font-medium text-foreground mb-3">Request Assisted Access</h3>
          <form
            onSubmit={async (e: React.FormEvent) => {
              e.preventDefault();
              try {
                await api("/api/platform/assisted-access", {
                  method: "POST",
                  body: JSON.stringify(form),
                });
                setShowCreateForm(false);
                setForm({ clientId: "", reason: "" });
                loadSessions();
              } catch (err) {
                console.error("Failed to create access request:", err);
              }
            }}
          >
            <input
              type="text"
              placeholder="GV Client ID"
              value={form.clientId}
              onChange={(e) => setForm({ ...form, clientId: e.target.value })}
              className="w-full rounded-lg border border-input px-3 py-2 mb-3 focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
            <textarea
              placeholder="Reason for requesting assisted access"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              className="w-full rounded-lg border border-input px-3 py-2 mb-3 focus:outline-none focus:ring-2 focus:ring-primary"
              rows={3}
              required
            ></textarea>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors">
                Request Access
              </button>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="rounded-lg border border-input px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-primary-foreground transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}