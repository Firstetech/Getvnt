"use client";

import { useState, useEffect, useRef } from "react";
import { api } from "@/lib/api-client";
import Link from "next/link";

interface ClientIdHistoryRecord {
  id: string;
  tenantId: string;
  oldClientId: string;
  newClientId: string;
  changedBy: string;
  changedAt: string;
  reason: string;
}

interface ClientIdHistoryFormData {
  oldClientId: string;
  newClientId: string;
  reason: string;
}

export default function ClientIdHistoryTable() {
  const [records, setRecords] = useState<ClientIdHistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ClientIdHistoryRecord | null>(null);
  const [form, setForm] = useState<ClientIdHistoryFormData>({
    oldClientId: "",
    newClientId: "",
    reason: "",
  });
  const tableRef = useRef<HTMLTableElement>(null);

  const loadRecords = async () => {
    setLoading(true);
    try {
      const data = await api<{ records: ClientIdHistoryRecord[] }>("/api/platform/client-id-history");
      setRecords(data.records);
    } catch (err) {
      console.error("Failed to load client ID history:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, []);

  const handleDelete = async (recordId: string) => {
    if (!window.confirm("Are you sure you want to remove this history record?")) return;
    try {
      await api(`/api/platform/client-id-history/${recordId}`, {
        method: "DELETE",
      });
      loadRecords();
    } catch (err) {
      console.error("Failed to delete history record:", err);
    }
  };

  const handleRevoke = async (recordId: string) => {
    if (!window.confirm("Are you sure you want to revoke this client ID?")) return;
    try {
      await api(`/api/platform/client-id-history/${recordId}/revoke`, {
        method: "POST",
      });
      loadRecords();
    } catch (err) {
      console.error("Failed to revoke client ID:", err);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto my-4" />
        <p className="text-muted-foreground">Loading client ID history...</p>
      </div>
    );
  }

  const formClassName = editing ? "bg-primary/5 border-primary" : "bg-card border-input";

  return (
    <div className="border rounded-lg p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-foreground">
          Client ID History <Link href="/platform/client-id-history/new" className="text-primary hover underline">New</Link>
        </h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Total: {records.length}</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full rounded-lg border border-input">
          <thead>
            <tr>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Old GV ID</th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">New GV ID</th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Changed By</th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Changed At</th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Reason</th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record.id} className="border-b transition-colors hover:bg-accent/30">
                <td className="p-3 font-medium text-foreground">{record.oldClientId}</td>
                <td className="p-3 font-medium text-primary">{record.newClientId}</td>
                <td className="p-3">
                  <span className="text-sm text-muted-foreground">{record.changedBy}</span>
                </td>
                <td className="p-3">
                  <span className="text-sm">{new Date(record.changedAt).toLocaleString()}</span>
                </td>
                <td className="p-3">
                  <span className="text-sm text-muted-foreground">{record.reason}</span>
                </td>
                <td className="p-3">
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditing(record)}
                      className="text-sm text-primary hover underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(record.id)}
                      className="text-sm text-destructive hover underline"
                    >
                      Remove
                    </button>
                    <button
                      onClick={() => handleRevoke(record.id)}
                      className={record.newClientId.startsWith("GV-") ? "text-sm text-success hover underline" : "text-sm text-destructive hover underline"}
                    >
                      {record.newClientId.startsWith("GV-") ? "Revoke" : "Assign"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {records.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-muted-foreground">
                  <p>No client ID history records found</p>
                  <p className="mt-2">Register new client ID assignments from the platform dashboard</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Form for creating/editing */}
      {showForm && (
        <div className={`mt-4 p-4 border rounded-lg ${formClassName}`}>
          <h3 className="font-medium text-foreground mb-3">
            {editing ? "Edit Client ID History" : "New Client ID Assignment"}
          </h3>
          <form
            onSubmit={async (e: React.FormEvent) => {
              e.preventDefault();
              try {
                if (editing) {
                  await api(`/api/platform/client-id-history/${editing.id}`, {
                    method: "POST",
                    body: JSON.stringify({ ...form, id: editing.id }),
                  });
                } else {
                  await api("/api/platform/client-id-history", {
                    method: "POST",
                    body: JSON.stringify(form),
                  });
                }
                setShowForm(false);
                setForm({ oldClientId: "", newClientId: "", reason: "" });
                loadRecords();
              } catch (err) {
                console.error("Failed to save client ID history:", err);
              }
            }}
          >
            <input
              type="text"
              placeholder="Old GV Client ID"
              value={form.oldClientId}
              onChange={(e) => setForm({ ...form, oldClientId: e.target.value })}
              className="w-full rounded-lg border border-input px-3 py-2 mb-3 focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
            <input
              type="text"
              placeholder="New GV Client ID"
              value={form.newClientId}
              onChange={(e) => setForm({ ...form, newClientId: e.target.value })}
              className="w-full rounded-lg border border-input px-3 py-2 mb-3 focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
            <textarea
              placeholder="Reason for client ID change"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              className="w-full rounded-lg border border-input px-3 py-2 mb-3 focus:outline-none focus:ring-2 focus:ring-primary"
              rows={3}
              required
            ></textarea>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors">
                {editing ? "Update" : "Create"}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-input px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-primary-foreground transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit form overlay */}
      {editing && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm"
          onClick={() => setEditing(null)}
          aria-label="Close edit modal"
        >
          <div
            className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 p-6 border rounded-lg bg-card shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-medium text-foreground mb-3">
              {editing ? "Edit" : "New"} Client ID Assignment
            </h3>
            <form
              onSubmit={async (e: React.FormEvent) => {
                e.preventDefault();
                try {
                  await api(`/api/platform/client-id-history/${editing?.id}`, {
                    method: "POST",
                    body: JSON.stringify({ ...form, id: editing?.id }),
                  });
                  setEditing(null);
                  setShowForm(false);
                  loadRecords();
                } catch (err) {
                  console.error("Failed to update client ID history:", err);
                }
              }}
            >
              <input
                type="text"
                placeholder="Old GV Client ID"
                value={form.oldClientId}
                onChange={(e) => setForm({ ...form, oldClientId: e.target.value })}
                className="w-full rounded-lg border border-input px-3 py-2 mb-3 focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
              <input
                type="text"
                placeholder="New GV Client ID"
                value={form.newClientId}
                onChange={(e) => setForm({ ...form, newClientId: e.target.value })}
                className="w-full rounded-lg border border-input px-3 py-2 mb-3 focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
              <textarea
                placeholder="Reason for client ID change"
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                className="w-full rounded-lg border border-input px-3 py-2 mb-3 focus:outline-none focus:ring-2 focus:ring-primary"
                rows={3}
                required
              ></textarea>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors">
                  Update
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-lg border border-input px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-primary-foreground transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}