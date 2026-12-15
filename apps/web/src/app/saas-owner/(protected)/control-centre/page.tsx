"use client";
export const dynamic = 'force-dynamic';
import { useState, useEffect } from "react";
import { Shield, Users, CreditCard, Database, CheckCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BrandingSettings } from "@/components/BrandingSettings";
import { api } from "@/lib/api-client";

interface SaasOwnerSummary {
  totals: {
    tenants: number;
    users: number;
    leads: number;
    contacts: number;
    activeSubscriptions: number;
    mrr: number;
    arr: number;
    pipelineValue: number;
    wonRevenue: number;
  };
  plans: Array<{
    id: string;
    key: string;
    name: string;
    price: number;
    currency: string;
    interval: string;
    tenants: number;
    subscriptions: number;
    isActive: boolean;
  }>;
  recentTenants: Array<{
    id: string;
    name: string;
    email: string;
    status: string;
    plan: { name: string };
    _count: { users: number; leads: number };
  }>;
}

type Stat = {
  label: string;
  value: string | number;
  change: string;
  Icon: React.ElementType;
  color: "success" | "warning" | "destructive" | "default";
};

export default function ControlCentrePage() {
  const [data, setData] = useState<SaasOwnerSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<SaasOwnerSummary>("/api/saas-owner/summary")
      .then(setData)
      .catch((e) => setError(e.message || "Failed to load dashboard"))
      .finally(() => setLoading(false));
  }, []);

  const money = (n: number) => `$${Math.round(n).toLocaleString()}`;
  const stats: Stat[] = data ? [
    { label: "Total Tenants", value: data.totals.tenants, change: `${data.totals.users} users across the platform`, Icon: Users, color: "default" },
    {
      label: "Active Subscriptions",
      value: data.totals.activeSubscriptions,
      change: `${data.totals.tenants > 0 ? Math.round((data.totals.activeSubscriptions / data.totals.tenants) * 100) : 0}% of tenants`,
      Icon: CheckCircle,
      color: "success",
    },
    { label: "Monthly Revenue", value: money(data.totals.mrr), change: `${money(data.totals.arr)} ARR`, Icon: CreditCard, color: "success" },
    { label: "Pipeline Value", value: money(data.totals.pipelineValue), change: `${money(data.totals.wonRevenue)} won revenue`, Icon: Database, color: "default" },
  ] : [];

  if (loading) return <div className="p-6">Loading...</div>;
  if (error) return <div className="p-6 text-destructive">{error}</div>;
  if (!data) return <div className="p-6">No data available</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.1]">
            Platform Control Centre
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mt-4">
            Manage tenants, subscriptions, and platform settings for your multi-tenant CRM ecosystem.
          </p>
        </div>
        <Button className="rounded-lg px-6 py-2.5">
          <Shield className="h-4 w-4 mr-2" />
          System Settings
        </Button>
      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${
                  stat.color === "success" ? "bg-success/10" :
                  stat.color === "warning" ? "bg-warning/10" :
                  stat.color === "destructive" ? "bg-destructive/10" :
                  "bg-muted/20"
                }`}>
                  <stat.Icon className={`h-4 w-4 ${
                    stat.color === "success" ? "text-success" :
                    stat.color === "warning" ? "text-warning" :
                    stat.color === "destructive" ? "text-destructive" :
                    "text-muted-foreground"
                  }`} />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <div className="text-2xl font-bold">{stat.value}</div>
                  <p className="text-xs text-muted-foreground">{stat.change}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Platform Health */}
      <Card>
        <CardHeader>
          <CardTitle>Platform Status</CardTitle>
          <CardDescription>System health overview</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-success/20 flex items-center justify-center">
                <Database className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="font-medium">Database</p>
                <p className="text-sm text-muted-foreground">Online & healthy</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-success/20 flex items-center justify-center">
                <Shield className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="font-medium">Authentication</p>
                <p className="text-sm text-muted-foreground">Operational</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-warning/20 flex items-center justify-center">
                <Clock className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="font-medium">API Gateway</p>
                <p className="text-sm text-muted-foreground">Operational</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent Tenants */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Tenants</CardTitle>
          <CardDescription>Latest workspaces on the platform</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {data.recentTenants.map((tenant) => (
              <div key={tenant.id} className="flex items-center gap-4 text-sm">
                <div className={`h-2 w-2 rounded-full ${tenant.status === "active" ? "bg-success" : "bg-warning"}`} />
                <p className="flex-1">
                  <span className="font-medium">{tenant.name}</span>
                  <span className="text-muted-foreground"> · {tenant.plan?.name ?? "No plan"}</span>
                </p>
                <span className="text-muted-foreground">{tenant._count.users} users · {tenant._count.leads} leads</span>
              </div>
            ))}
            {data.recentTenants.length === 0 && (
              <p className="text-muted-foreground">No tenants yet</p>
            )}
          </div>
        </CardContent>
      </Card>
      
      {/* Branding Settings */}
      <BrandingSettings />
    </div>
  );
}