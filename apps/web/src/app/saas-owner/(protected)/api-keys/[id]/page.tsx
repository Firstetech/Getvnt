"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Save, Shield, Copy, Check, X, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, Field, ErrorText, Loading, Notice } from "@/components/saas-owner/ui";

interface ApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  status: string;
  lastUsedAt: string | null;
  createdAt: string;
}

export default function ApiKeyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [key, setKey] = useState<ApiKey | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [resolvedId, setResolvedId] = useState<string | null>(null);

  useEffect(() => {
    params.then((p) => setResolvedId(p.id));
  }, [params]);

  useEffect(() => {
    if (!resolvedId) return;
    api<{ key: ApiKey }>(`/api/saas-owner/api-keys/${resolvedId}`)
      .then((data) => setKey(data.key))
      .catch((e) => setError(e.message || "Failed to load API key"))
      .finally(() => setLoading(false));
  }, [resolvedId]);

  const revoke = async () => {
    if (!key) return;
    try {
      await api(`/api/saas-owner/api-keys/${key.id}`, { method: "DELETE" });
      setNotice("API key revoked.");
      window.history.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Revoke failed");
    }
  };

  const copyPublicKey = async () => {
    await navigator.clipboard.writeText(key?.keyPrefix ?? "");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) return <div className="p-6"><Loading /></div>;

  if (!key) return <div className="p-6">API key not found</div>;

  return (
    <div className="space-y-6">
      <PageHeader
        title={key.name}
        description={`Prefix: ${key.keyPrefix} · Scopes: ${key.scopes.length}`}
        actions={
          <>
            <Button variant="outline" onClick={() => window.history.back()}>
              <X className="mr-2 h-4 w-4" /> Back to keys
            </Button>
          </>
        }
      />

      {error && <ErrorText>{error}</ErrorText>}
      {notice && <Notice tone="success">{notice}</Notice>}

      <Card>
        <CardContent className="pt-6 space-y-4">
          <h3 className="text-lg font-medium mb-3">Key Details</h3>
          <Field label="Name">
            <input className="block w-full px-3 py-2 border border-input rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary" 
              value={key.name} 
              onChange={(e) => setKey({ ...key, name: e.target.value })} 
            />
          </Field>
          <Field label="Scopes (comma separated)">
            <input
              className="block w-full px-3 py-2 border border-input rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary"
              value={key.scopes.join(", ")}
              onChange={(e) => setKey({ ...key, scopes: e.target.value.split(",").map(s => s.trim()) })}
            />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <h3 className="text-lg font-medium mb-3">Usage</h3>
          <div className="text-sm text-muted-foreground">
            <p>Created: {new Date(key.createdAt).toLocaleString()}</p>
            <p>Last used: {key.lastUsedAt ? new Date(key.lastUsedAt).toLocaleString() : "Never"}</p>
            <p>Status: {key.status}</p>
            <p>Prefix (public): {key.keyPrefix}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <h3 className="text-lg font-medium mb-3">Scope Details</h3>
          <div className="flex flex-wrap gap-2">
            {key.scopes.map((s) => (
              <span key={s} className="px-2 py-1 text-xs bg-muted rounded">{s}</span>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-2">
        <Button variant="destructive" onClick={revoke} disabled={saving}>
          <X className="mr-2 h-4 w-4" /> Revoke key
        </Button>
      </div>
    </div>
  );
}