"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, Rocket, Users, Database, AlertCircle, CheckCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, StatusBadge, Table, ErrorText, Loading, Notice } from "@/components/saas-owner/ui";

interface Deployment {
  id: string;
  name: string;
  version: string;
  environment: string;
  status: string;
  deployedAt: string;
  deployedBy?: { id: string; name: string; email: string } | null;
  _count: { tenants: number; workers: number };
}

const ENVIRONMENTS = ["production", "staging", "development"];

export default function DeploymentsPage() {
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ deployments: Deployment[] }>("/api/saas-owner/deployments");
      setDeployments(data.deployments);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load deployments");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const active = deployments.filter((d) => d.status === "active");
  const latest = deployments[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Deployment Management"
        description="Monitor and manage platform deployments."
        actions={<Button variant="outline" onClick={load} disabled={loading}><RefreshCw className="mr-2 h-4 w-4" /> Refresh</Button>}
      />

      {error && <ErrorText>{error}</ErrorText>}
      {notice && <Notice tone="success">{notice}</Notice>}

      {latest && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-success/20 flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="font-medium">Active deployment</p>
                <p className="text-sm text-muted-foreground">
                  {latest.name} v{latest.version} on {latest.environment}
                </p>
              </div>
              <Button variant="outline" size="sm">
                <AlertCircle className="mr-2 h-4 w-4" /> Rollback
              </Button>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold">{latest._count.tenants}</p>
                <p className="text-xs text-muted-foreground">Tenants</p>
              </div>
              <div>
                <p className="text-2xl font-bold">{latest._count.workers}</p>
                <p className="text-xs text-muted-foreground">Workers</p>
              </div>
              <div>
                <p className="text-2xl font-bold">Production</p>
                <p className="text-xs text-muted-foreground">Live</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <Loading />
          ) : (
            <Table
              headers={["Name", "Version", "Environment", "Status", "Deployed", "Tenants"]}
              isEmpty={deployments.length === 0}
            >
              {deployments.map((d) => (
                <tr key={d.id} className="border-b border-input/60 last:border-0">
                  <td className="px-2 py-3 font-medium">{d.name}</td>
                  <td className="px-2 py-3">v{d.version}</td>
                  <td className="px-2 py-3 text-xs">
                    <span className="capitalize">{d.environment}</span>
                  </td>
                  <td className="px-2 py-3"><StatusBadge value={d.status} /></td>
                  <td className="px-2 py-3 text-xs text-muted-foreground">
                    {new Date(d.deployedAt).toLocaleString()}
                  </td>
                  <td className="px-2 py-3">{d._count.tenants}</td>
                </tr>
              ))}
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}