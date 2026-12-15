"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, Plus, Shield, Copy, Check, X, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, StatusBadge, Table, ErrorText, Loading, Notice } from "@/components/saas-owner/ui";

interface ApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  status: string;
  lastUsedAt: string | null;
  createdAt: string;
}

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "My API Key", scopes: ["read"] as string[] });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ keys: ApiKey[]; scopes: string[] }>("/api/saas-owner/api-keys");
      setKeys(data.keys);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load API keys");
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
      const data = await api<{ key: { id: string; name: string; prefix: string; scopes: string[]; createdAt: string }; token: string }>(
        "/api/saas-owner/api-keys",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      // Store the new key temporarily for display
      setKeys((prev) => [
        {
          ...data.key,
          keyPrefix: data.key.prefix,
          status: "active",
          lastUsedAt: null,
        } as ApiKey,
        ...prev,
      ]);
      setShowCreate(false);
      setForm({ name: "My API Key", scopes: ["read"] });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create key");
    } finally {
      setBusy(null);
    }
  };

  const revoke = async (id: string) => {
    setBusy(id);
    try {
      await api(`/api/saas-owner/api-keys/${id}`, { method: "DELETE" });
      setNotice("API key revoked.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Revoke failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="API Keys & Webhooks"
        description="Generate and manage API keys for platform access."
        actions={
          <>
            <Button variant="outline" onClick={load} disabled={loading}>
              <RefreshCw className="mr-2 h-4 w-4" /> Refresh
            </Button>
            <Button onClick={() => setShowCreate((v) => !v)}>
              <Plus className="mr-2 h-4 w-4" /> New key
            </Button>
          </>
        }
      />

      {error && <ErrorText>{error}</ErrorText>}
      {notice && <Notice tone="success">{notice}</Notice>}

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <Loading />
          ) : (
            <Table
              headers={["Name", "Scopes", "Status", "Last used", "Actions"]}
              isEmpty={keys.length === 0}
            >
              {keys.map((k) => (
                <tr key={k.id} className="border-b border-input/60 last:border-0">
                  <td className="px-2 py-3">
                    {k.name}
                    <p className="text-xs text-muted-foreground">{k.keyPrefix}</p>
                  </td>
                  <td className="px-2 py-3">
                    <span className="text-xs">{k.scopes.join(", ")}</span>
                  </td>
                  <td className="px-2 py-3"><StatusBadge value={k.status} /></td>
                  <td className="px-2 py-3 text-xs text-muted-foreground">
                    {k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleString() : "Never"}
                  </td>
                  <td className="px-2 py-3">
                    <Button size="sm" variant="ghost" onClick={() => navigator.clipboard.writeText(k.keyPrefix)}>
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => revoke(k.id)} disabled={busy === k.id}>
                      <X className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </CardContent>
      </Card>

      {showCreate && (
        <Card>
          <CardContent className="pt-6">
            <form onSubmit={create} className="grid gap-4 max-w-md">
              <div>
                <label className="text-sm font-medium">Name</label>
                <input required className="mt-1 block w-full px-3 py-2 border border-input rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary" 
                  value={form.name} 
                  onChange={(e) => setForm({ ...form, name: e.target.value })} 
                />
              </div>
              <div>
                <label className="text-sm font-medium">Scopes (comma separated)</label>
                <input
                  className="mt-1 block w-full px-3 py-2 border border-input rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  value={form.scopes.join(", ")}
                  onChange={(e) => setForm({ ...form, scopes: e.target.value.split(",").map(s => s.trim()) })}
                  placeholder="read, write, read:tenants"
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={busy === "create"}>
                  {busy === "create" ? "Creating…" : "Create key"}
                </Button>
                <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}