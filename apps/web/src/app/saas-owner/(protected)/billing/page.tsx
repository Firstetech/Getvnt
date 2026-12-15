"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, StatusBadge, Table, ErrorText, Loading, Notice } from "@/components/saas-owner/ui";

interface SubscriptionRow {
  id: string;
  status: string;
  plan: { id: string; name: string; price: number; currency: string; interval: string };
  currentPeriodStart: string;
  currentPeriodEnd: string;
  trialEnd: string | null;
  createdAt: string;
  tenant: { id: string; name: string; slug: string };
}

interface MRR {
  mrr: number;
  arr: number;
  activeSubscriptions: number;
  churnedMrr: number;
  pipelineValue: number;
  wonRevenue: number;
  currency: string;
}

const money = (n: number, currency = "USD") => `${currency} ${n > 0 ? Math.round(n).toLocaleString() : 0}`;

export default function BillingPage() {
  const [subscriptions, setSubscriptions] = useState<SubscriptionRow[]>([]);
  const [mrr, setMrr] = useState<MRR | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ subscriptions: SubscriptionRow[]; mrr: MRR }>("/api/saas-owner/billing");
      setSubscriptions(data.subscriptions);
      setMrr(data.mrr);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load billing data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const activeSubs = subscriptions.filter((s) => s.status === "active");
  const currency = mrr?.currency ?? "USD";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing Administration"
        description="Manage subscriptions, view invoices, and monitor platform revenue."
        actions={
          <>
            <Button variant="outline" onClick={load} disabled={loading}>
              <RefreshCw className="mr-2 h-4 w-4" /> Refresh
            </Button>
            <Link href="/saas-owner/billing/invoices">
              <Button>
                <Download className="mr-2 h-4 w-4" /> Invoices
              </Button>
            </Link>
          </>
        }
      />

      {error && <ErrorText>{error}</ErrorText>}
      {notice && <Notice tone="success">{notice}</Notice>}

      {loading ? (
        <Loading />
      ) : (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Monthly Recurring Revenue</p>
              <p className="text-2xl font-bold">{money(mrr?.mrr ?? 0, currency)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Annual Recurring Revenue</p>
              <p className="text-2xl font-bold">{money(mrr?.arr ?? 0, currency)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Active Subscriptions</p>
              <p className="text-2xl font-bold">{activeSubs.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Pipeline Value</p>
              <p className="text-2xl font-bold">{money(mrr?.pipelineValue ?? 0, currency)}</p>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <Loading />
          ) : (
            <Table
              headers={["Tenant", "Plan", "Status", "Trial ends", "Period end", "Actions"]}
              isEmpty={subscriptions.length === 0}
            >
              {subscriptions.map((s) => (
                <tr key={s.id} className="border-b border-input/60 last:border-0">
                  <td className="px-2 py-3">
                    <Link href={`/saas-owner/tenants/${s.tenant.id}`} className="font-medium hover:text-primary">
                      {s.tenant.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">{s.tenant.slug}</p>
                  </td>
                  <td className="px-2 py-3">{s.plan.name}</td>
                  <td className="px-2 py-3">
                    <StatusBadge value={s.status} />
                  </td>
                  <td className="px-2 py-3 text-xs text-muted-foreground">
                    {s.trialEnd ? new Date(s.trialEnd).toLocaleDateString() : "—"}
                  </td>
                  <td className="px-2 py-3 text-xs text-muted-foreground">
                    {new Date(s.currentPeriodEnd).toLocaleDateString()}
                  </td>
                  <td className="px-2 py-3">
                    <Link href={`/saas-owner/billing/subscriptions/${s.id}`}>
                      <Button size="sm">View</Button>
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