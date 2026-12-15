"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, Plus, Megaphone, X, Check, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, StatusBadge, Table, Field, inputClass, ErrorText, Loading, Notice } from "@/components/saas-owner/ui";

interface Announcement {
  id: string;
  title: string;
  content: string;
  status: string;
  priority: number;
  audience: string[];
  publishedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

const AUDIENCES = ["all", "tenants", "admins", "developers"];

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", content: "", priority: 1, audience: ["all"], status: "draft" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ announcements: Announcement[] }>("/api/saas-owner/announcements");
      setAnnouncements(data.announcements);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load announcements");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("create");
    try {
      await api("/api/saas-owner/announcements", { method: "POST", body: JSON.stringify(form) });
      setNotice("Announcement created.");
      setShowCreate(false);
      setForm({ title: "", content: "", priority: 1, audience: ["all"], status: "draft" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create announcement");
    } finally {
      setBusy(null);
    }
  };

  const patch = async (id: string, body: Record<string, unknown>) => {
    setBusy(id);
    try {
      await api(`/api/saas-owner/announcements/${id}`, { method: "PATCH", body: JSON.stringify(body) });
      setNotice("Announcement updated.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(null);
    }
  };

  const del = async (id: string) => {
    setBusy(id);
    try {
      await api(`/api/saas-owner/announcements/${id}`, { method: "DELETE" });
      setNotice("Announcement deleted.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Announcements"
        description="Broadcast important messages to users across the platform."
        actions={
          <>
            <Button variant="outline" onClick={load} disabled={loading}>
              <RefreshCw className="mr-2 h-4 w-4" /> Refresh
            </Button>
            <Button onClick={() => setShowCreate((v) => !v)}>
              <Plus className="mr-2 h-4 w-4" /> New announcement
            </Button>
          </>
        }
      />

      {error && <ErrorText>{error}</ErrorText>}
      {notice && <Notice tone="success">{notice}</Notice>}

      {showCreate && (
        <Card>
          <CardContent className="pt-6">
            <form onSubmit={create} className="grid gap-4 max-w-2xl">
              <Field label="Title"><input required className={inputClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
              <Field label="Content"><textarea required className={inputClass} rows={4} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></Field>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Priority"><input type="number" min={1} max={5} className={inputClass} value={form.priority} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} /></Field>
                <Field label="Status">
                  <select className={inputClass} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </Field>
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={busy === "create"}>{busy === "create" ? "Creating…" : "Publish"}</Button>
                <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <Loading />
          ) : (
            <Table
              headers={["Title", "Status", "Priority", "Audience", "Created", "Actions"]}
              isEmpty={announcements.length === 0}
            >
              {announcements.map((a) => (
                <tr key={a.id} className="border-b border-input/60 last:border-0">
                  <td className="px-2 py-3 font-medium">{a.title}</td>
                  <td className="px-2 py-3"><StatusBadge value={a.status} /></td>
                  <td className="px-2 py-3">{a.priority}</td>
                  <td className="px-2 py-3 text-xs">{a.audience.join(", ")}</td>
                  <td className="px-2 py-3 text-xs text-muted-foreground">{new Date(a.createdAt).toLocaleDateString()}</td>
                  <td className="px-2 py-3">
                    {a.status === "draft" && (
                      <Button size="sm" onClick={() => patch(a.id, { status: "published" })} disabled={busy === a.id}>
                        Publish
                      </Button>
                    )}
                    {a.status === "published" && (
                      <Button size="sm" variant="ghost" onClick={() => patch(a.id, { status: "draft" })} disabled={busy === a.id}>
                        <Clock className="h-4 w-4" />
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => del(a.id)} disabled={busy === a.id}>
                      <X className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}