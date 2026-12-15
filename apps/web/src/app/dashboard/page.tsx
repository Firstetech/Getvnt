"use client";

import { redirect } from "next/navigation";
import { useState, useEffect } from "react";
import { BarChart3, TrendingUp, Users, Shield, DollarSign } from "lucide-react";
import { api } from "@/lib/api-client";

interface LeadSourceStats {
  source: string;
  count: number;
  percentage: number;
}

interface Deal {
  id: string;
  name: string;
  value: number;
  currency: string;
  stage: string;
  createdAt: string;
}

interface DashboardMetrics {
  totals: {
    contacts: number;
    companies: number;
    leads: number;
    pipelineValue: number;
    wonRevenue: number;
    conversionRate: number;
    tasksDue: number;
    overdueTasks: number;
  };
  leadsBySource: { source: string; count: number }[];
  dealsByStage: { stage: string; count: number; value: number }[];
}

interface AnalyticsData {
  totals: DashboardMetrics["totals"];
  leadSources: LeadSourceStats[];
  deals: Deal[];
}

export default function DashboardPage() {
  const [timeRange, setTimeRange] = useState("30d");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<DashboardMetrics>("/api/dashboard/metrics")
      .then((metrics) => {
        api<{ leadSources: LeadSourceStats[] }>("/api/analytics/lead-sources")
          .then((leadSources) => {
            setData({
              totals: metrics.totals,
              leadSources: leadSources.leadSources,
              deals: metrics.dealsByStage.map((d, i) => ({
                id: `deal-${i}`,
                name: d.stage,
                value: d.value,
                currency: "USD",
                stage: d.stage,
                createdAt: "",
              })),
            });
          })
          .catch(() => {
            setData({
              totals: metrics.totals,
              leadSources: [],
              deals: metrics.dealsByStage.map((d, i) => ({
                id: `deal-${i}`,
                name: d.stage,
                value: d.value,
                currency: "USD",
                stage: d.stage,
                createdAt: "",
              })),
            });
          });
      })
      .catch(() => {
        setData({
          totals: { contacts: 0, companies: 0, leads: 0, pipelineValue: 0, wonRevenue: 0, conversionRate: 0, tasksDue: 0, overdueTasks: 0 },
          leadSources: [],
          deals: [],
        });
      })
      .finally(() => setLoading(false));
  }, [timeRange]);

  const formatMoney = (value: number, currency = "USD") => {
    try {
      return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value);
    } catch {
      return `${currency} ${Math.round(value).toLocaleString()}`;
    }
  };

  const pipelineValue = data?.totals.pipelineValue ?? 0;
  const wonRevenue = data?.totals.wonRevenue ?? 0;
  const conversionRate = data?.totals.conversionRate ?? 0;
  const contacts = data?.totals.contacts ?? 0;
  const leads = data?.totals.leads ?? 0;
  const deals = data?.deals.length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.05] max-w-3xl">
            Insights. Growth. Success.
            <span className="bg-brand-gradient bg-clip-text text-transparent">
              Drive Your CRM.
            </span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mt-4">
            Track your sales performance and insights
          </p>
        </div>
        <select
          value={timeRange}
          onChange={(e) => setTimeRange(e.target.value)}
          className="border border-input rounded-lg px-4 py-2.5 bg-background text-foreground text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <option value="7d">Last 7 Days</option>
          <option value="30d">Last 30 Days</option>
          <option value="90d">Last 90 Days</option>
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-5">
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-muted-foreground" />
            <div>
              <div className="text-2xl font-bold text-foreground">{formatMoney(pipelineValue)}</div>
              <p className="text-xs text-muted-foreground">Total Pipeline</p>
            </div>
          </div>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <div>
              <div className="text-2xl font-bold text-foreground">{contacts.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">Total Contacts</p>
            </div>
          </div>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-muted-foreground" />
            <div>
              <div className="text-2xl font-bold text-foreground">{leads.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">Total Leads</p>
            </div>
          </div>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-success" />
            <div>
              <div className="text-2xl font-bold text-foreground">{conversionRate}%</div>
              <p className="text-xs text-muted-foreground">Conversion Rate</p>
            </div>
          </div>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
            <div>
              <div className="text-2xl font-bold text-foreground">{deals}</div>
              <p className="text-xs text-muted-foreground">Active Deals</p>
            </div>
          </div>
        </div>
      </div>

      <div className="border border-input bg-card rounded-3xl shadow-sm">
        <div className="p-6 border-b border-input">
          <h2 className="text-lg font-semibold text-foreground">Sales Pipeline Funnel</h2>
          <p className="text-xs text-muted-foreground">Conversion from leads to closed deals</p>
        </div>
        <div className="p-6">
          <div className="h-64 bg-muted/20 rounded-lg flex items-center justify-center">
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto" />
              </div>
            ) : data ? (
              <p className="text-muted-foreground">Charts will be rendered when analytics are available</p>
            ) : (
              <p className="text-muted-foreground">No analytics data</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="border border-input bg-card rounded-3xl shadow-sm">
          <div className="p-6 border-b border-input">
            <h2 className="text-lg font-semibold text-foreground">Lead Source Performance</h2>
          </div>
          <div className="p-6">
            {loading ? (
              <div className="text-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto" />
              </div>
            ) : (data?.leadSources ?? []).length === 0 ? (
              <p className="text-center py-4 text-muted-foreground">
                No lead source data available
              </p>
            ) : (
              (data?.leadSources ?? []).map((item) => (
                <div key={item.source} className="flex items-center gap-3">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{item.source}</p>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-sm font-medium text-foreground">{item.count}</span>
                </div>
              ))
            )}
          </div>
          <div className="border border-input bg-card rounded-3xl shadow-sm">
            <div className="p-6 border-b border-input">
              <h2 className="text-lg font-semibold text-foreground">Won Revenue</h2>
            </div>
            <div className="p-6">
              <div className="h-64 bg-muted/20 rounded-lg flex items-center justify-center">
                {wonRevenue > 0 ? (
                  <p className="text-muted-foreground">Revenue chart will appear here</p>
                ) : (
                  <p className="text-muted-foreground">
                    {wonRevenue > 0 ? "No revenue data" : "No closed deals yet"}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}