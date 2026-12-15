"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, Plus, Globe, Send, Clock, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, StatusBadge, Table, ErrorText, Loading, Notice, Field } from "@/components/saas-owner/ui";

interface Webhook {
  id: string;
  name: string;
  url: string;
  events: string[];
  status: string;
  isActive: boolean;
  lastDeliveryAt: string | null;
  failureCount: number;
  createdAt: string;
  keyPrefix: string;
  tenant?: { id: string; name: string } | null;
}

const EVENT_CATEGORIES = {
  tenant: ["tenant.created", "tenant.updated", "tenant.suspended", "tenant.deleted"],
  user: ["user.created", "user.updated", "user.suspended", "user.deleted"],
  subscription: ["subscription.created", "subscription.updated", "subscription.cancelled"],
  deal: ["deal.created", "deal.won", "deal.lost"],
  all: ["*"],
};

export default function WebhooksPage({ params }: { params: Promise<{ id: string }> }) {
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "My Webhook", url: "", secret: "", events: [] as string[], isActive: true });
  const [resolvedId, setResolvedId] = useState<string | null>(null);

  useEffect(() => {
    params.then((p) => setResolvedId(p.id));
  }, [params]);

  useEffect(() => {
    if (!resolvedId) return;
    api<{ webhook: Webhook }>(`/api/saas-owner/webhooks/${resolvedId}`)
      .then((data) => setWebhooks([data.webhook]))
      .catch((e) => setError(e.message || "Failed to load webhook"))
      .finally(() => setLoading(false));
  }, [resolvedId]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ webhooks: Webhook[] }>("/api/saas-owner/webhooks");
      setWebhooks(data.webhooks);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load webhooks");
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
      await api("/api/saas-owner/webhooks", { method: "POST", body: JSON.stringify(form) });
      setNotice("Webhook created.");
      setShowCreate(false);
      setForm({ name: "My Webhook", url: "", secret: "", events: [] as string[], isActive: true });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create webhook");
    } finally {
      setBusy(null);
    }
  };

  const patch = async (id: string, body: Record<string, unknown>) => {
    setBusy(id);
    try {
      await api(`/api/saas-owner/webhooks/${id}`, { method: "PATCH", body: JSON.stringify(body) });
      setNotice("Webhook updated.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(null);
    }
  };

  const deleteWebhook = async (id: string) => {
    setBusy(id);
    try {
      await api(`/api/saas-owner/webhooks/${id}`, { method: "DELETE" });
      setNotice("Webhook deleted.");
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
        title="Platform Webhooks"
        description="Configure webhooks to receive real-time notifications about platform events."
        actions={
          <>
            <Button variant="outline" onClick={load} disabled={loading}>
              <RefreshCw className="mr-2 h-4 w-4" /> Refresh
            </Button>
            <Button onClick={() => setShowCreate((v) => !v)}>
              <Plus className="mr-2 h-4 w-4" /> New webhook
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
              <div>
                <label className="text-sm font-medium">Name</label>
                <input required className="mt-1 block w-full px-3 py-2 border border-input rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label className="text-sm font-medium">Webhook URL</label>
                <input required type="url" className="mt-1 block w-full px-3 py-2 border border-input rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://example.com/webhook" />
              </div>
              <div>
                <label className="text-sm font-medium">Signing secret</label>
                <input type="password" className="mt-1 block w-full px-3 py-2 border border-input rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary" value={form.secret} onChange={(e) => setForm({ ...form, secret: e.target.value })} placeholder="Used to verify webhook signatures" />
              </div>
              <Field label="Events">
                <div className="space-y-2">
                  {Object.entries(EVENT_CATEGORIES).map(([cat, events]) => (
                    <div key={cat} className="flex flex-wrap gap-2">
                      {events.map((event, i) => (
                        <label key={i} className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={form.events.includes(event)}
                            onChange={(e) => {
                              const newEvents = e.target.checked
                                ? [...new Set([...form.events, event])]
                                : form.events.filter(ev => ev !== event);
                              setForm({ ...form, events: newEvents });
                            }}
                          />
                          <span className="text-xs">{event}</span>
                        </label>
                      ))}
                    </div>
                  ))}
                </div>
              </Field>
              <div className="flex gap-2">
                <Button type="submit" disabled={busy === "create"}>
                  {busy === "create" ? "Creating…" : "Create webhook"}
                </Button>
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
              headers={["Name", "Events", "Status", "Last delivery", "Actions"]}
              isEmpty={webhooks.length === 0}
            >
              {webhooks.map((w) => (
                <tr key={w.id} className="border-b border-input/60 last:border-0">
                  <td className="px-2 py-3 font-medium">{w.name}</td>
                  <td className="px-2 py-3">
                    {w.events.includes("*") ? "All events" : w.events.slice(0, 3).join(", ")}
                  </td>
                  <td className="px-2 py-3"><StatusBadge value={w.status} /></td>
                  <td className="px-2 py-3 text-xs text-muted-foreground">
                    {w.lastDeliveryAt ? new Date(w.lastDeliveryAt).toLocaleString() : "Never"}
                  </td>
                  <td className="px-2 py-3">
                    <Button size="sm" onClick={() => patch(w.id, { isActive: !w.isActive })} disabled={busy === w.id}>
                      {w.isActive ? "Disable" : "Enable"}
                    </Button>
                    <Link href={`/saas-owner/webhooks/${w.id}`}>
                      <Button size="sm" variant="ghost">Settings</Button>
                    </Link>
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