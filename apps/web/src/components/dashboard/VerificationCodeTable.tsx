"use client";

import { useState, useEffect, useRef } from "react";
import { api } from "@/lib/api-client";
import Link from "next/link";

interface VerificationCode {
  id: string;
  code: string;
  clientId: string;
  staffId: string;
  requestId: string;
  expiresAt: string;
  used: boolean;
  createdAt: string;
}

interface VerificationCodeFormData {
  clientId: string;
  reason: string;
}

export default function VerificationCodeTable() {
  const [codes, setCodes] = useState<VerificationCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<VerificationCodeFormData>({ clientId: "", reason: "" });
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<VerificationCode | null>(null);
  const tableRef = useRef<HTMLTableElement>(null);

  const loadCodes = async () => {
    setLoading(true);
    try {
      const data = await api<{ codes: VerificationCode[] }>("/api/platform/verification-codes");
      setCodes(data.codes);
    } catch (err) {
      console.error("Failed to load verification codes:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCodes();
  }, []);

  const handleDelete = async (codeId: string) => {
    if (!window.confirm("Are you sure you want to delete this verification code?")) return;
    try {
      await api(`/api/platform/verification-codes/${codeId}`, {
        method: "DELETE",
      });
      loadCodes();
    } catch (err) {
      console.error("Failed to delete verification code:", err);
    }
  };

  const handleRevoke = async (codeId: string) => {
    if (!window.confirm("Are you sure you want to revoke this code?")) return;
    try {
      await api(`/api/platform/verification-codes/${codeId}/revoke`, {
        method: "POST",
      });
      loadCodes();
    } catch (err) {
      console.error("Failed to revoke code:", err);
    }
  };

  const formCardClassName = "mt-4 p-4 border rounded-lg bg-card border-input";

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto my-4" />
        <p className="text-muted-foreground">Loading verification codes...</p>
      </div>
    );
  }

  return (
    <div className="border rounded-lg p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-foreground">
          Verification Codes <Link href="/platform/verification-codes/new" className="text-primary hover underline">New</Link>
        </h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Total: {codes.length}</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full rounded-lg border border-input">
          <thead>
            <tr>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Code</th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Client ID</th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Staff ID</th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Expires At</th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Used</th>
              <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {codes.map((code) => (
              <tr key={code.id} className="border-b transition-colors hover:bg-accent/30">
                <td className="p-3 font-medium text-foreground">{code.code}</td>
                <td className="p-3 font-medium text-primary">{code.clientId}</td>
                <td className="p-3">
                  <span className="text-sm text-muted-foreground">{code.staffId}</span>
                </td>
                <td className="p-3">
                  <span className="text-sm">{new Date(code.expiresAt).toLocaleString()}</span>
                </td>
                <td className="p-3">
                  <span className="text-sm">
                    {code.used ? "Yes" : "No"}
                  </span>
                </td>
                <td className="p-3">
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditing(code)}
                      className="text-sm text-primary hover underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(code.id)}
                      className="text-sm text-destructive hover underline"
                    >
                      Delete
                    </button>
                    <button
                      onClick={() => handleRevoke(code.id)}
                      className="text-sm text-primary hover underline"
                    >
                      Revoke
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {codes.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-muted-foreground">
                  <p>No verification codes found</p>
                  <p className="mt-2">Create a new code from the platform dashboard</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className={formCardClassName}>
          <h3 className="font-medium text-foreground mb-3">
            {editing ? "Edit Verification Code" : "Create New Verification Code"}
          </h3>
          <form
            onSubmit={async (e: React.FormEvent) => {
              e.preventDefault();
              try {
                if (editing) {
                  await api(`/api/platform/verification-codes/${editing.id}`, {
                    method: "POST",
                    body: JSON.stringify({ ...form, id: editing.id }),
                  });
                } else {
                  await api("/api/platform/verification-codes", {
                    method: "POST",
                    body: JSON.stringify(form),
                  });
                }
                setShowForm(false);
                setForm({ clientId: "", reason: "" });
                loadCodes();
              } catch (err) {
                console.error("Failed to save verification code:", err);
              }
            }}
          >
            <input
              type="text"
              placeholder="Client ID"
              value={form.clientId}
              onChange={(e) => setForm({ ...form, clientId: e.target.value })}
              className="w-full rounded-lg border border-input px-3 py-2 mb-3 focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
            <textarea
              placeholder="Reason"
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
            <h3 className="font-medium text-foreground mb-3">Edit Verification Code</h3>
            <form
              onSubmit={async (e: React.FormEvent) => {
                e.preventDefault();
                try {
                  await api(`/api/platform/verification-codes/${editing?.id}`, {
                    method: "POST",
                    body: JSON.stringify({ ...form, id: editing?.id }),
                  });
                  setEditing(null);
                  setShowForm(false);
                  loadCodes();
                } catch (err) {
                  console.error("Failed to update verification code:", err);
                }
              }}
            >
              <input
                type="text"
                placeholder="Client ID"
                value={form.clientId}
                onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                className="w-full rounded-lg border border-input px-3 py-2 mb-3 focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
              <textarea
                placeholder="Reason"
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
                <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-input px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-primary-foreground transition-colors">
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