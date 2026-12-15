"use client";

import { useState, useEffect } from "react";
import { CreditCard, RefreshCw, AlertCircle, CheckCircle, Loader2, ArrowUpRight, Download, Settings, Zap, FileText, Users, User, Target, Brain } from "lucide-react";
import { api } from "@/lib/api-client";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/Progress";
import { formatDate } from "@/lib/api-client";

interface Plan {
  id: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  interval: string;
  maxUsers: number | null;
  maxContacts: number | null;
  maxLeads: number | null;
  maxAutomations: number | null;
  maxAiRequests: number | null;
  isActive: boolean;
}

interface Subscription {
  id: string;
  planId: string;
  status: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  canceledAt: string | null;
  plan: Plan;
}

interface Invoice {
  id: string;
  number: string;
  amount: number;
  currency: string;
  status: string;
  periodStart: string;
  periodEnd: string;
  paidAt: string | null;
  provider: string | null;
  providerInvoiceId: string | null;
  createdAt: string;
}

interface AiUsage {
  period: string;
  requests: number;
  tokens: number;
  cost: number;
}

interface BillingOverview {
  plan: Plan | null;
  subscription: Subscription | null;
  invoices: Invoice[];
  usage: {
    users: number;
    contacts: number;
    leads: number;
    automations: number;
    ai: AiUsage[];
  };
  limits: {
    users: number;
    contacts: number;
    leads: number;
    automations: number;
    aiRequests: number;
  };
}

export function BillingManager() {
  const [data, setData] = useState<BillingOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const response = await api<BillingOverview>("/api/billing");
      setData(response);
    } catch (error) {
      console.error("Failed to fetch billing data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
        <h3 className="text-lg font-medium text-foreground mb-2">Unable to load billing information</h3>
        <Button onClick={handleRefresh} variant="outline" className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Try Again
        </Button>
      </div>
    );
  }

  const { plan, subscription, invoices, usage, limits } = data;
  const currentPlan = subscription?.plan || plan;
  const isActive = subscription?.status === "active" || subscription?.status === "trialing";
  const isPastDue = subscription?.status === "past_due";
  const isCanceled = subscription?.status === "canceled";

  const getUsagePercent = (used: number, limit: number) => {
    if (limit === 0) return 0;
    return Math.min((used / limit) * 100, 100);
  };

  const getStatusBadge = (status: string) => {
    const colors: Record<string, "default" | "secondary" | "destructive" | "outline" | "success"> = {
      active: "success",
      trialing: "secondary",
      past_due: "destructive",
      canceled: "destructive",
      unpaid: "destructive",
      pending: "outline",
    };
    return <Badge variant={colors[status] || "outline"}>{status}</Badge>;
  };

  const getInvoiceStatusBadge = (status: string) => {
    const colors: Record<string, "default" | "secondary" | "destructive" | "outline" | "success"> = {
      paid: "success",
      open: "secondary",
      draft: "outline",
      void: "destructive",
      uncollectible: "destructive",
    };
    return <Badge variant={colors[status] || "outline"}>{status}</Badge>;
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency,
      minimumFractionDigits: 2,
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.05] max-w-3xl">
            Billing &{" "}
            <span className="bg-brand-gradient bg-clip-text text-transparent">
              Subscription.
            </span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mt-4">
            Manage your plan, view invoices, and monitor usage
          </p>
        </div>
        <Button onClick={handleRefresh} disabled={refreshing} variant="outline" className="gap-2">
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Current Plan */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                <CreditCard className="h-8 w-8 text-primary" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-foreground">{currentPlan?.name || "No Active Plan"}</h2>
                <p className="text-muted-foreground">{currentPlan?.description || "No subscription active"}</p>
                <div className="flex items-center gap-4 mt-2">
                  <span className="text-3xl font-bold text-foreground">
                    {currentPlan ? formatCurrency(currentPlan.price, currentPlan.currency) : "$0.00"}
                    <span className="text-lg font-normal text-muted-foreground">/{currentPlan?.interval || "month"}</span>
                  </span>
                  {subscription && (
                    <div className="flex items-center gap-2">
                      {getStatusBadge(subscription.status)}
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              {currentPlan && (
                <Button variant="outline" className="gap-2">
                  <Settings className="h-4 w-4" />
                  Manage Plan
                </Button>
              )}
              {subscription && !isCanceled && (
                <Button variant="secondary" className="gap-2">
                  <Zap className="h-4 w-4" />
                  Upgrade Plan
                </Button>
              )}
            </div>
          </div>

          {subscription && (
            <div className="mt-6 pt-6 border-t">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Billing Period</p>
                  <p className="font-medium">
                    {formatDate(subscription.currentPeriodStart)} - {formatDate(subscription.currentPeriodEnd)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Next Renewal</p>
                  <p className="font-medium">{formatDate(subscription.currentPeriodEnd)}</p>
                </div>
                {subscription.canceledAt && (
                  <div>
                    <p className="text-sm text-muted-foreground">Canceled On</p>
                    <p className="font-medium text-destructive">{formatDate(subscription.canceledAt)}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Usage Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <UsageCard
          title="Team Members"
          used={usage.users}
          limit={limits.users}
          icon={<Users className="h-5 w-5" />}
        />
        <UsageCard
          title="Contacts"
          used={usage.contacts}
          limit={limits.contacts}
          icon={<User className="h-5 w-5" />}
        />
        <UsageCard
          title="Leads"
          used={usage.leads}
          limit={limits.leads}
          icon={<Target className="h-5 w-5" />}
        />
        <UsageCard
          title="Automations"
          used={usage.automations}
          limit={limits.automations}
          icon={<Zap className="h-5 w-5" />}
        />
        <UsageCard
          title="AI Requests"
          used={usage.ai[0]?.requests || 0}
          limit={limits.aiRequests}
          icon={<Brain className="h-5 w-5" />}
        />
      </div>

      {/* Invoices */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Invoices</CardTitle>
            <CardDescription>View and download your billing history</CardDescription>
          </div>
          <Button variant="outline" className="gap-2" size="sm">
            <Download className="h-4 w-4" />
            Export All
          </Button>
        </CardHeader>
        <CardContent>
          {invoices.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">No invoices yet</h3>
              <p className="text-muted-foreground">Your invoices will appear here after your first billing cycle</p>
            </div>
          ) : (
            <div className="space-y-3">
              {invoices.slice(0, 10).map((invoice) => (
                <InvoiceRow
                  key={invoice.id}
                  invoice={invoice}
                  formatCurrency={formatCurrency}
                  getStatusBadge={getInvoiceStatusBadge}
                />
              ))}
              {invoices.length > 10 && (
                <div className="text-center pt-4">
                  <Button variant="ghost" size="sm">
                    View {invoices.length - 10} more invoices
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* AI Usage History */}
      {usage.ai.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>AI Usage History</CardTitle>
            <CardDescription>Track your AI consumption over time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {usage.ai.map((ai) => (
                <div key={ai.period} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Brain className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{formatPeriod(ai.period)}</p>
                      <p className="text-sm text-muted-foreground">{ai.requests.toLocaleString()} requests • {ai.tokens.toLocaleString()} tokens</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-foreground">{formatCurrency(ai.cost, "USD")}</p>
                    <p className="text-sm text-muted-foreground">Estimated cost</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function UsageCard({
  title,
  used,
  limit,
  icon,
}: {
  title: string;
  used: number;
  limit: number;
  icon: React.ReactNode;
}) {
  const percent = limit === 0 ? 0 : Math.min((used / limit) * 100, 100);
  const isUnlimited = limit === 0;
  const isNearLimit = percent >= 80 && !isUnlimited;
  const isOverLimit = percent >= 100 && !isUnlimited;

  return (
    <Card className={isOverLimit ? "border-destructive/50" : ""}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isOverLimit ? "bg-destructive/10" : isNearLimit ? "bg-warning/10" : "bg-primary/10"}`}>
              {icon}
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{title}</p>
              <p className="text-2xl font-bold text-foreground">{used.toLocaleString()}</p>
            </div>
          </div>
          {isUnlimited ? (
            <Badge variant="secondary">Unlimited</Badge>
          ) : (
            <Badge variant={isOverLimit ? "destructive" : isNearLimit ? "destructive" : "outline"}>
              {used.toLocaleString()} / {limit.toLocaleString()}
            </Badge>
          )}
        </div>
        {!isUnlimited && (
          <div className="mt-4">
            <Progress value={percent} max={100} className={isOverLimit ? "bg-destructive/20" : isNearLimit ? "bg-warning/20" : ""} />
            <p className="text-xs text-muted-foreground mt-1 text-right">{Math.round(percent)}% used</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function InvoiceRow({
  invoice,
  formatCurrency,
  getStatusBadge,
}: {
  invoice: Invoice;
  formatCurrency: (amount: number, currency: string) => string;
  getStatusBadge: (status: string) => React.ReactElement;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 border rounded-lg hover:bg-muted/50">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center">
          <FileText className="h-5 w-5 text-secondary" />
        </div>
        <div>
          <p className="font-medium">{invoice.number}</p>
          <p className="text-sm text-muted-foreground">
            {formatDate(invoice.periodStart)} - {formatDate(invoice.periodEnd)}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-4 sm:ml-auto">
        <div className="text-right">
          <p className="font-medium text-foreground">{formatCurrency(invoice.amount, invoice.currency)}</p>
          <p className="text-sm text-muted-foreground">{invoice.currency}</p>
        </div>
        {getStatusBadge(invoice.status)}
        {invoice.paidAt && (
          <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
            <Download className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

function formatPeriod(period: string) {
  const [year, month] = period.split("-");
  const date = new Date(parseInt(year), parseInt(month) - 1);
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}