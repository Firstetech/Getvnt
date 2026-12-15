"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, Plus, Shield, FileDown, Share2, Database } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, StatusBadge, Table, ErrorText, Loading, Notice } from "@/components/saas-owner/ui";

interface Integration {
  id: string;
  name: string;
  provider: string;
  status: string;
  isActive: boolean;
  lastSyncAt: string | null;
  lastTestedAt: string | null;
  createdAt: string;
  tenant?: { id: string; name: string; slug: string; status: string } | null;
  lastError?: string | null;
  configured: Record<string, boolean>;
}

export default function IntegrationsPage() {
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ integrations: Integration[] }>("/api/saas-owner/integrations");
      setIntegrations(data.integrations);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load integrations");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const active = integrations.filter((i) => i.isActive);

  const lastSyncDtos = integrations.filter((i) => i.lastSyncAt).map((i) => new Date(i.lastSyncAt as string));
  const lastSync = lastSyncDtos.length > 0 ? new Date(Math.max(...lastSyncDtos.map((d) => d.getTime()))).toLocaleString() : "—";

  const toggle = async (id: string, active: boolean) => {
    setBusy(id);
    try {
      await api(`/api/saas-owner/integrations/${id}`, { method: "PATCH", body: JSON.stringify({ isActive: active }) });
      setNotice(`${active ? "Enabled" : "Disabled"}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Integrations"
        description="Connect third-party services to your platform."
        actions={
          <>
            <Button variant="outline" onClick={load} disabled={loading}>
              <RefreshCw className="mr-2 h-4 w-4" /> Refresh
            </Button>
            <Link href="/saas-owner/integrations/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" /> New integration
              </Button>
            </Link>
          </>
        }
      />

      {error && <ErrorText>{error}</ErrorText>}
      {notice && <Notice tone="success">{notice}</Notice>}

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Active integrations</p>
            <p className="text-2xl font-bold">{active.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Total integrations</p>
            <p className="text-2xl font-bold">{integrations.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Last sync</p>
            <p className="text-2xl font-bold text-sm">{lastSync}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <Loading />
          ) : (
            <Table
              headers={["Name", "Provider", "Status", "Last sync", "Tenant", "Actions"]}
              isEmpty={integrations.length === 0}
            >
              {integrations.map((i) => (
                <tr key={i.id} className="border-b border-input/60 last:border-0">
                  <td className="px-2 py-3">
                    {i.tenant ? (
                      <Link href={`/saas-owner/tenants/${i.tenant.id}`} className="font-medium hover:text-primary">{i.name}</Link>
                    ) : (
                      <p className="font-medium">{i.name}</p>
                    )}
                  </td>
                  <td className="px-2 py-3 text-xs">{i.provider.replace("_", " ")}</td>
                  <td className="px-2 py-3"><StatusBadge value={i.status} /></td>
                  <td className="px-2 py-3 text-xs text-muted-foreground">
                    {i.lastSyncAt ? new Date(i.lastSyncAt as string).toLocaleString() : "—"}
                  </td>
                  <td className="px-2 py-3">
                    {i.tenant ? <Link href={`/saas-owner/tenants/${i.tenant.id}`} className="text-sm hover:text-primary">{i.tenant.name}</Link> : "System"}
                  </td>
                  <td className="px-2 py-3">
                    <Button size="sm" onClick={() => toggle(i.id, !i.isActive)} disabled={busy === i.id}>
                      {i.isActive ? "Disable" : "Enable"}
                    </Button>
                    <Link href={`/saas-owner/integrations/${i.id}`}>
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