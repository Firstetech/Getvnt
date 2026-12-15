"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, TrendingUp, Users, CreditCard, Activity, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, ErrorText, Loading, Notice } from "@/components/saas-owner/ui";
import { inputClass } from "@/components/saas-owner/ui";

interface AnalyticsData {
  overview: {
    totalTenants: number;
    totalUsers: number;
    activeTenants: number;
    churnRate: number;
    growthRate: number;
    mrr: number;
    arr: number;
    currency: string;
  };
  growth: Array<{
    date: string;
    tenants: number;
    revenue: number;
    users: number;
  }>;
  retention: {
    day7: number;
    day30: number;
    day90: number;
  };
  funnel: {
    signups: number;
    activated: number;
    paying: number;
    retained: number;
  };
}

const money = (n: number, currency = "USD") => `${currency} ${n > 0 ? Math.round(n).toLocaleString() : 0}`;

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [period, setPeriod] = useState<"7d" | "30d" | "90d">("30d");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<AnalyticsData>(`/api/saas-owner/analytics?period=${period}`);
      setData(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load analytics");
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <div className="p-6"><Loading /></div>;

  const stats = data?.overview ?? {
    totalTenants: 0,
    totalUsers: 0,
    activeTenants: 0,
    churnRate: 0,
    growthRate: 0,
    mrr: 0,
    arr: 0,
    currency: "USD",
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Analytics"
        description="Comprehensive metrics and insights for your SaaS platform."
        actions={
          <>
            <Button variant="outline" onClick={load} disabled={loading}>
              <RefreshCw className="mr-2 h-4 w-4" /> Refresh
            </Button>
            <select value={period} onChange={(e) => setPeriod(e.target.value as any)} className="block w-full px-3 py-2 border border-input rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent">
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </select>
          </>
        }
      />

      {error && <ErrorText>{error}</ErrorText>}
      {notice && <Notice tone="success">{notice}</Notice>}

      <div className="grid gap-4 md:grid-cols-6">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Total tenants</p>
            <p className="text-2xl font-bold">{stats.totalTenants}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Active tenants</p>
            <p className="text-2xl font-bold">{stats.activeTenants}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Total users</p>
            <p className="text-2xl font-bold">{stats.totalUsers}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">MRR</p>
            <p className="text-2xl font-bold">{money(stats.mrr, stats.currency)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">ARR</p>
            <p className="text-2xl font-bold">{money(stats.arr, stats.currency)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Growth rate</p>
            <p className="text-2xl font-bold text-success">+{stats.growthRate}%</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="pt-6">
            <h3 className="text-lg font-medium mb-4">User & Tenant Growth</h3>
            {data?.growth ? (
              <div className="h-48">
                <div className="grid grid-cols-4 gap-2 text-xs text-muted-foreground mb-2">
                  {data.growth.slice(0, 7).map((g, i) => (
                    <div key={i}>{new Date(g.date).toLocaleDateString(undefined, { day: "numeric" })}</div>
                  ))}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {data.growth.slice(0, 7).map((g, i) => (
                    <div key={i} className="text-center">
                      <div className="text-sm font-medium">{g.tenants}</div>
                      <div className="text-xs text-muted-foreground">tenants</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground">Growth data unavailable</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <h3 className="text-lg font-medium mb-4">Customer Funnel</h3>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Signups</span>
                  <span>{data?.funnel.signups ?? 0}</span>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Activated</span>
                  <span>{data?.funnel.activated ?? 0}</span>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Paying customers</span>
                  <span>{data?.funnel.paying ?? 0}</span>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>30+ day retained</span>
                  <span>{data?.funnel.retained ?? 0}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          <h3 className="text-lg font-medium mb-4">Retention</h3>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="text-center">
              <p className="text-2xl font-bold text-success">{data?.retention.day7 ?? 0}%</p>
              <p className="text-sm text-muted-foreground">Day 7</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-success">{data?.retention.day30 ?? 0}%</p>
              <p className="text-sm text-muted-foreground">Day 30</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-success">{data?.retention.day90 ?? 0}%</p>
              <p className="text-sm text-muted-foreground">Day 90</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}