"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, Database, Shield, Server, Clock, AlertCircle, CheckCircle,Cpu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, StatusBadge, ErrorText, Loading, Notice } from "@/components/saas-owner/ui";

interface HealthStatus {
  database: { status: string; latencyMs: number; error?: string | null };
  auth: { status: string; latencyMs: number; error?: string | null };
  api: { status: string; latencyMs: number; error?: string | null };
  redis?: { status: string; latencyMs: number; error?: string | null };
  queues: { status: string; pending: number; processing: number | null; error?: string | null };
  storage: { status: string; usedPercent: number; error?: string | null };
  uptime: number;
  version: string;
  platformStartedAt: string;
}

const formatUptime = (seconds: number) => {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

export default function HealthPage() {
  const [data, setData] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<HealthStatus>("/api/saas-owner/health");
      setData(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load health data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, [load]);

  const getStatus = (status: string) => (status === "ok" || status === "healthy" ? "active" : status === "degraded" ? "warning" : "failed");
  const statusColor = (status: string) => {
    if (status === "ok" || status === "healthy") return "text-success";
    if (status === "degraded" || status === "warning") return "text-warning";
    return "text-destructive";
  };

  if (loading) return <div className="p-6"><Loading /></div>;

  const services = data ? [
    { name: "Database", icon: Database, status: data.database.status, details: `${data.database.latencyMs}ms latency` },
    { name: "API Gateway", icon: Server, status: data.api.status, details: `${data.api.latencyMs}ms latency` },
    { name: "Authentication", icon: Shield, status: data.auth.status, details: `${data.auth.latencyMs}ms latency` },
    { name: "Storage", icon: Database, status: data.storage.status, details: `${data.storage.usedPercent}% used` },
    { name: "Task Queues", icon: Clock, status: data.queues.status, details: `${data.queues.pending} pending` },
  ] : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Health"
        description="Real-time monitoring of platform infrastructure and services."
        actions={<Button variant="outline" onClick={load} disabled={loading}><RefreshCw className="mr-2 h-4 w-4" /> Refresh</Button>}
      />

      {error && <ErrorText>{error}</ErrorText>}
      {notice && <Notice tone="success">{notice}</Notice>}

      {data && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Uptime</p>
              <p className="text-2xl font-bold">{formatUptime(data.uptime)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Database</p>
              <p className={`text-2xl font-bold ${statusColor(data.database.status)}`}>
                {data.database.status === "ok" ? "Online" : "Issue"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">API Gateway</p>
              <p className={`text-2xl font-bold ${statusColor(data.api.status)}`}>
                {data.api.status === "ok" ? "Online" : "Issue"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Version</p>
              <p className="text-2xl font-bold">v{data.version}</p>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardContent className="pt-6">
          <h3 className="text-lg font-medium mb-4">Service Status</h3>
          {loading ? (
            <Loading />
          ) : (
            <div className="grid gap-4">
              {services.map((s) => (
                <div key={s.name} className="flex items-center justify-between p-4 border border-input rounded-lg">
                  <div className="flex items-center gap-3">
                    {s.icon && <s.icon className={`h-5 w-5 ${statusColor(s.status)}`} />}
                    <div>
                      <p className="font-medium">{s.name}</p>
                      <p className="text-xs text-muted-foreground">{s.details}</p>
                    </div>
                  </div>
                  <StatusBadge value={s.status} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {data && (
        <Card>
          <CardContent className="pt-6">
            <h3 className="text-lg font-medium mb-4">Platform Information</h3>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-sm text-muted-foreground">Started at</p>
                <p className="font-medium">{new Date(data.platformStartedAt).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Pending queue</p>
                <p className="font-medium">{data.queues.pending} jobs</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}