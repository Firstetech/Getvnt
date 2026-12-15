"use client";
export const dynamic = 'force-dynamic';
import Link from "next/link";
import { useState, useEffect } from "react";
import { 
  Users, 
  Shield, 
  BarChart3, 
  TrendingUp, 
  Star, 
  Clock, 
  Sparkles,
  Check,
  FileText,
  PlusCircle
} from "lucide-react";
import { api, formatMoney } from "@/lib/api-client";

interface DashboardMetrics {
  totals: {
    contacts: number;
    leads: number;
    qualifiedLeads: number;
    pipelineValue: number;
    wonRevenue: number;
    conversionRate: number;
    openDeals: number;
  };
  recentLeads: {
    id: string;
    fullName: string;
    email: string;
    leadScore: number;
    qualificationCategory: "hot" | "warm" | "cold";
  }[];
  dealsByStage: { stage: string; count: number; value: number }[];
}

const STAGE_COLORS = ["bg-blue-500", "bg-green-500", "bg-purple-500", "bg-yellow-500", "bg-emerald-500"];

interface StatCard {
  title: string;
  value: string | number;
  change: string;
  changeType: "increase" | "decrease";
  icon: React.ElementType;
}


function StatCard({ stat }: { stat: StatCard }) {
  const Icon = stat.icon;
  const getLink = () => {
    if (stat.title === "Total Contacts") return "/dashboard/contacts";
    if (stat.title === "Active Leads") return "/dashboard/leads";
    if (stat.title === "Pipeline Value") return "/dashboard/pipeline";
    return "/dashboard/analytics";
  };
  
  return (
    <Link href={getLink()} className="block border rounded-xl p-6 hover:shadow-lg transition-shadow">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-muted-foreground">{stat.title}</h3>
        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
          <Icon className="h-5 w-5 text-primary" />
        </div>
      </div>
      <div className="text-2xl font-bold mb-2">{stat.value}</div>
      <div className="flex items-center text-xs">
        <Check className="h-3 w-3 text-success mr-1" />
        <span className="text-success">{stat.change}</span>
      </div>
    </Link>
  );
}

export default function OverviewPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [contacts, setContacts] = useState<{ id: string; name: string; companyLabel: string | null; email: string | null; status: string }[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [metricsData, contactData] = await Promise.all([
          api<DashboardMetrics>("/api/dashboard/metrics"),
          api<{ contacts: { id: string; name: string; companyLabel: string | null; email: string | null; status: string }[] }>("/api/contacts?pageSize=4"),
        ]);
        if (!active) return;
        setMetrics(metricsData);
        setContacts(contactData.contacts ?? []);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Could not load dashboard");
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const stats: StatCard[] = [
    {
      title: "Total Contacts",
      value: metrics?.totals.contacts ?? "—",
      change: `${metrics?.totals.leads ?? 0} active leads in the workspace`,
      changeType: "increase",
      icon: Users,
    },
    {
      title: "Active Leads",
      value: metrics?.totals.leads ?? "—",
      change: `${metrics?.totals.qualifiedLeads ?? 0} qualified · ${metrics?.totals.openDeals ?? 0} open deals`,
      changeType: "increase",
      icon: Shield,
    },
    {
      title: "Pipeline Value",
      value: metrics ? formatMoney(metrics.totals.pipelineValue) : "—",
      change: `${metrics ? formatMoney(metrics.totals.wonRevenue) : "—"} won revenue`,
      changeType: "increase",
      icon: BarChart3,
    },
    {
      title: "Conversion Rate",
      value: metrics ? `${metrics.totals.conversionRate}%` : "—",
      change: "Calculated from live lead statuses",
      changeType: "increase",
      icon: TrendingUp,
    },
  ];

  const hotLeads = (metrics?.recentLeads ?? []).filter((lead) => lead.qualificationCategory === "hot");
  const pipelineStages = (metrics?.dealsByStage ?? []).slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.1]">
            Capture. Manage. Convert.{" "}
            <span className="bg-brand-gradient bg-clip-text text-transparent">
              Every Customer Relationship.
            </span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mt-4">
            Bring your leads, contacts, deals and sales automation together in one intelligent
            CRM platform.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/dashboard/contacts/new" className="inline-flex items-center justify-center rounded-lg text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-md hover:-translate-y-0.5 px-6 py-2.5 shadow-sm">
            <PlusCircle className="mr-2 h-4 w-4" />
            Get Started
          </Link>
          <Link href="/dashboard/leads/new" className="inline-flex items-center justify-center rounded-lg text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-card hover:bg-accent/50 hover:text-accent-foreground px-6 py-2.5">
            <Sparkles className="mr-2 h-4 w-4" />
            Explore the Platform
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>
      )}

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} stat={stat} />
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-4 text-foreground">Quick Actions</h3>
          <div className="space-y-3">
            <Link href="/dashboard/leads/new" className="w-full inline-flex items-center justify-center rounded-lg border border-input bg-background px-6 py-2.5 text-sm font-medium hover:bg-accent/50 transition-colors">
              <Star className="mr-2 h-4 w-4 text-primary" />
              Create Lead
            </Link>
            <Link href="/dashboard/contacts/new" className="w-full inline-flex items-center justify-center rounded-lg border border-input bg-background px-6 py-2.5 text-sm font-medium hover:bg-accent/50 transition-colors">
              <Users className="mr-2 h-4 w-4 text-primary" />
              Add Contact
            </Link>
            <Link href="/dashboard/deals/new" className="w-full inline-flex items-center justify-center rounded-lg border border-input bg-background px-6 py-2.5 text-sm font-medium hover:bg-accent/50 transition-colors">
              <Shield className="mr-2 h-4 w-4 text-primary" />
              New Deal
            </Link>
            <Link href="/dashboard/activities/new" className="w-full inline-flex items-center justify-center rounded-lg border border-input bg-background px-6 py-2.5 text-sm font-medium hover:bg-accent/50 transition-colors">
              <Clock className="mr-2 h-4 w-4 text-primary" />
              Log Activity
            </Link>
          </div>
        </div>

        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm md:col-span-2 lg:col-span-1">
          <h3 className="text-lg font-semibold mb-4 text-foreground">Recent Contacts</h3>
          <div className="space-y-3">
            {contacts.map((contact) => (
              <Link key={contact.id} href={`/dashboard/contacts/${contact.id}`} className="flex items-center justify-between p-3 border border-input rounded-lg hover:bg-accent/30 transition-colors">
                <div>
                  <p className="text-sm font-medium text-foreground">{contact.name}</p>
                  <p className="text-xs text-muted-foreground">{contact.companyLabel ?? "No company"}</p>
                  <p className="text-xs text-muted-foreground">{contact.email ?? "—"}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                    contact.status === "customer" 
                      ? "bg-success/10 text-success" 
                      : contact.status === "prospect" 
                      ? "bg-warning/10 text-warning" 
                      : "bg-muted text-muted-foreground"
                  }`}>
                    {contact.status}
                  </span>
                </div>
              </Link>
            ))}
            {contacts.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <p>No contacts yet</p>
              </div>
            )}
          </div>
        </div>

        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm md:col-span-2 lg:col-span-1">
          <h3 className="text-lg font-semibold mb-4 text-foreground">Hot Leads</h3>
          <div className="space-y-3">
            {hotLeads.map((lead) => (
              <Link key={lead.id} href={`/dashboard/leads/${lead.id}`} className="flex items-center justify-between p-3 border border-input rounded-lg hover:bg-accent/30 transition-colors">
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">{lead.fullName}</p>
                  <p className="text-xs text-muted-foreground">{lead.email}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="w-2 h-2 rounded-full bg-destructive" />
                    <span className="text-xs text-muted-foreground">AI Score: {lead.leadScore}</span>
                  </div>
                </div>
              </Link>
            ))}
            {hotLeads.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <p>No hot leads at the moment</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pipeline Summary */}
      <div className="border border-input bg-card rounded-3xl shadow-sm">
        <div className="p-6 border-b border-input">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-foreground">Pipeline Summary</h3>
            <Link href="/dashboard/pipeline" className="text-sm font-medium text-primary hover:underline">
              View All Deals
            </Link>
          </div>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-5 gap-4 text-center">
            {pipelineStages.map((deal, index) => (
              <div key={deal.stage} className="text-center p-4 bg-muted/20 rounded-lg border border-input">
                <div className={`w-2 h-2 rounded-full mx-auto ${STAGE_COLORS[index % STAGE_COLORS.length]}`} />
                <div className="text-lg font-semibold mt-2">{deal.count}</div>
                <div className="text-xs text-muted-foreground">{deal.stage}</div>
                <div className="text-xs font-medium mt-1">{formatMoney(deal.value)}</div>
              </div>
            ))}
            {pipelineStages.length === 0 && (
              <div className="col-span-5 text-center py-6 text-muted-foreground">No deals in the pipeline yet</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}