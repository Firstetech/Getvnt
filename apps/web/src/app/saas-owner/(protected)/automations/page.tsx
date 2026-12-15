"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, Plus, Activity, CheckCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, StatusBadge, Table, ErrorText, Loading, Notice } from "@/components/saas-owner/ui";

interface Automation {
  id: string;
  name: string;
  trigger: string;
  status: string;
  isActive: boolean;
  lastRunAt: string | null;
  createdAt: string;
  tenant: { id: string; name: string } | null;
  runs: { id: string; status: string; startedAt: string; finishedAt: string | null }[];
}

export default function AutomationsPage() {
  const [automations, setAutomations] = useState<Automation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ automations: Automation[] }>("/api/saas-owner/automations");
      setAutomations(data.automations);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load automations");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const active = automations.filter((a) => a.isActive);
  const lastHour = automations.filter((a) => a.lastRunAt && new Date(a.lastRunAt) > new Date(Date.now() - 60 * 60 * 1000));

  const toggle = async (id: string, active: boolean) => {
    setBusy(id);
    try {
      await api(`/api/saas-owner/automations/${id}`, { method: "PATCH", body: JSON.stringify({ isActive: active }) });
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
        title="Platform Automations"
        description="Manage platform-wide automation workflows."
        actions={
          <>
            <Button variant="outline" onClick={load} disabled={loading}>
              <RefreshCw className="mr-2 h-4 w-4" /> Refresh
            </Button>
            <Link href="/saas-owner/automations/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" /> New automation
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
            <p className="text-sm text-muted-foreground">Active automations</p>
            <p className="text-2xl font-bold">{active.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Ran in last hour</p>
            <p className="text-2xl font-bold">{lastHour.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Total executions</p>
            <p className="text-2xl font-bold">
              {automations.reduce((sum, a) => sum + a.runs.length, 0)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <Loading />
          ) : (
            <Table
              headers={["Name", "Trigger", "Status", "Last run", "Tenant", "Actions"]}
              isEmpty={automations.length === 0}
            >
              {automations.map((a) => (
                <tr key={a.id} className="border-b border-input/60 last:border-0">
                  <td className="px-2 py-3">
                    {a.tenant ? (
                      <Link href={`/saas-owner/tenants/${a.tenant.id}`} className="font-medium hover:text-primary">{a.name}</Link>
                    ) : (
                      <p className="font-medium">{a.name}</p>
                    )}
                  </td>
                  <td className="px-2 py-3 text-xs">{a.trigger}</td>
                  <td className="px-2 py-3">
                    <StatusBadge value={a.isActive ? "active" : a.status} />
                  </td>
                  <td className="px-2 py-3 text-xs text-muted-foreground">
                    {a.lastRunAt ? new Date(a.lastRunAt).toLocaleString() : "—"}
                  </td>
                  <td className="px-2 py-3">
                    {a.tenant ? (
                      <Link href={`/saas-owner/tenants/${a.tenant.id}`} className="text-sm hover:text-primary">{a.tenant.name}</Link>
                    ) : "—"}
                  </td>
                  <td className="px-2 py-3">
                    <Button size="sm" onClick={() => toggle(a.id, !a.isActive)} disabled={busy === a.id}>
                      {a.isActive ? "Disable" : "Enable"}
                    </Button>
                    <Link href={`/saas-owner/automations/${a.id}`}>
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