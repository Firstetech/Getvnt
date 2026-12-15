"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, Search, User, Shield, AlertCircle, CheckCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, StatusBadge, Table, Field, inputClass, ErrorText, Loading, Notice } from "@/components/saas-owner/ui";

interface AuditLog {
  id: string;
  actorType: string;
  actorId: string;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string | null;
  targetType: string;
  targetId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
  ipAddress: string | null;
  userAgent: string | null;
}

const ACTION_CATEGORIES: Record<string, string> = {
  auth: "Authentication",
  audit: "Audit log",
  tenant: "Tenant management",
  user: "User management",
  owner: "Owner management",
  plan: "Plan management",
  billing: "Billing",
  branding: "Branding",
  ai: "AI configuration",
  integration: "Integration",
  webhook: "Webhook",
  automation: "Automation",
  backup: "Backup",
  deployment: "Deployment",
  config: "Platform config",
  support: "Support",
  security: "Security",
  general: "General",
};

export default function AuditLogPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [actorType, setActorType] = useState("");
  const [actionCategory, setActionCategory] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (actorType) params.set("actorType", actorType);
      if (actionCategory) params.set("actionCategory", actionCategory);
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);
      const data = await api<{ logs: AuditLog[] }>(`/api/saas-owner/audit?${params}`);
      setLogs(data.logs);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load audit logs");
    } finally {
      setLoading(false);
    }
  }, [q, actorType, actionCategory, dateFrom, dateTo]);

  useEffect(() => {
    load();
  }, [load]);

  const clearFilters = () => {
    setQ("");
    setActorType("");
    setActionCategory("");
    setDateFrom("");
    setDateTo("");
  };

  const count = (action: string) => logs.filter((l) => l.action === action).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Log"
        description="Comprehensive record of all platform administrative actions and events."
        actions={<Button variant="outline" onClick={load} disabled={loading}><RefreshCw className="mr-2 h-4 w-4" /> Refresh</Button>}
      />

      {error && <ErrorText>{error}</ErrorText>}
      {notice && <Notice tone="success">{notice}</Notice>}

      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="flex flex-wrap gap-2">
            <input placeholder="Search by action, entity, user..." className={`${inputClass} max-w-xs`} value={q} onChange={(e) => setQ(e.target.value)} />
            <select className={`${inputClass} max-w-[180px]`} value={actorType} onChange={(e) => setActorType(e.target.value)}>
              <option value="">All actors</option>
              <option value="owner">Owner</option>
              <option value="user">User</option>
            </select>
            <select className={`${inputClass} max-w-[180px]`} value={actionCategory} onChange={(e) => setActionCategory(e.target.value)}>
              <option value="">All actions</option>
              {Object.entries(ACTION_CATEGORIES).map(([cat, label]) => <option key={cat} value={cat}>{label}</option>)}
            </select>
            <input type="date" className={inputClass} value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
            <input type="date" className={inputClass} value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
            <Button variant="ghost" size="sm" onClick={clearFilters}>Clear</Button>
          </div>

          <div className="grid gap-4 md:grid-cols-6">
            <div className="text-center">
              <p className="text-2xl font-bold">{logs.length}</p>
              <p className="text-xs text-muted-foreground">Total entries</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{count("tenant.created")}</p>
              <p className="text-xs text-muted-foreground">Tenants created</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{count("plan.updated")}</p>
              <p className="text-xs text-muted-foreground">Plan changes</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{count("user.suspended")}</p>
              <p className="text-xs text-muted-foreground">Users suspended</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{count("platform.branding_updated")}</p>
              <p className="text-xs text-muted-foreground">Branding updates</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{count("tenant.suspended")}</p>
              <p className="text-xs text-muted-foreground">Tenants suspended</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <Loading />
          ) : (
            <Table
              headers={["Time", "Actor", "Action", "Entity", "IP"]}
              isEmpty={logs.length === 0}
            >
              {logs.map((log) => (
                <tr key={log.id} className="border-b border-input/60 last:border-0">
                  <td className="px-2 py-3 text-xs text-muted-foreground">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-2 py-3">
                    {log.actorType === "owner" ? (
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-primary" />
                        <p className="font-medium">{log.actorName}</p>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <p className="font-medium">{log.actorName}</p>
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-3 text-xs">
                    {ACTION_CATEGORIES[log.action.split(".")[0] as keyof typeof ACTION_CATEGORIES] ?? "General"}
                  </td>
                  <td className="px-2 py-3 text-xs">
                    {log.entityType}.{log.entityId ?? "—"}
                  </td>
                  <td className="px-2 py-3 text-xs text-muted-foreground">
                    {log.ipAddress ?? "—"}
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