"use client";
export const dynamic = 'force-dynamic';
import { useState, useEffect } from "react";
import { Layers, Plus, Filter, ArrowUp, Calendar } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api-client";

interface PipelineStage {
  id: string;
  name: string;
  key: string;
  order: number;
  probability: number;
  color: string;
  isClosedWon: boolean;
  isClosedLost: boolean;
  deals: { id: string; name: string; value: number; probability: number; closeDate: string | null }[];
}

interface Pipeline {
  id: string;
  name: string;
  isDefault: boolean;
  stages: PipelineStage[];
}

interface Deal {
  id: string;
  name: string;
  value: number;
  currency: string;
  probability: number;
  stageId: string | null;
  closeDate: string | null;
  owner: { firstName: string | null; lastName: string | null; email: string } | null;
  company: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
}

export default function PipelinePage() {
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [activePipelineId, setActivePipelineId] = useState<string | null>(null);

  useEffect(() => {
    api<{ pipelines: Pipeline[] }>("/api/pipelines").then((data) => {
      setPipelines(data.pipelines);
      const defaultPipe = data.pipelines.find((p) => p.isDefault);
      if (defaultPipe) setActivePipelineId(defaultPipe.id);
    });

    api<{ deals: Deal[] }>(`/api/deals?pageSize=100&status=open`).then((data) => {
      setDeals(data.deals);
    });

    api<{ deals: Deal[] }>(`/api/deals?pageSize=100&status=won`).then((data) => {
      setDeals((prev) => [...prev, ...data.deals]);
    });

    api<{ deals: Deal[] }>(`/api/deals?pageSize=100&status=lost`).then((data) => {
      setDeals((prev) => [...prev, ...data.deals]);
    });

    setTimeout(() => setLoading(false), 500);
  }, []);

  const activePipeline = pipelines.find((p) => p.id === activePipelineId) || pipelines[0];

  // Calculate stage deals and values
  const stageData: Record<string, { deals: Deal[]; value: number }> = {};

  if (activePipeline) {
    activePipeline.stages.forEach((stage) => {
      const stageDealIds = deals.filter((d) => d.stageId === stage.id).map((d) => d.id);
      const stageDeals = deals.filter((d) => d.stageId === stage.id);
      const value = stageDeals.reduce((sum, d) => sum + (Number(d.value) || 0), 0);
      stageData[stage.id] = { deals: stageDeals, value };
    });
  }

  const totalPipelineValue = deals
    .filter((d) => d.stageId && activePipeline?.stages.find((s) => s.id === d.stageId && !s.isClosedWon && !s.isClosedLost))
    .reduce((sum, d) => sum + (Number(d.value) || 0), 0);

  const totalWon = deals.filter((d) => d.closedAt && activePipeline?.stages.find((s) => s.id === d.stageId && s.isClosedWon)).length;
  const wonValue = deals
    .filter((d) => d.closedAt && activePipeline?.stages.find((s) => s.id === d.stageId && s.isClosedWon))
    .reduce((sum, d) => sum + (Number(d.value) || 0), 0);

  const openDealsCount = deals.filter((d) =>
    activePipeline?.stages.find((s) => s.id === d.stageId && !s.isClosedWon && !s.isClosedLost),
  ).length;

  const winRate = openDealsCount + totalWon > 0 ? Math.round((totalWon / (openDealsCount + totalWon)) * 100) : 0;

  const formatMoney = (value: number, currency = "USD") => {
    try {
      return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value);
    } catch {
      return `${currency} ${Math.round(value).toLocaleString()}`;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.05] max-w-3xl">
            Your{" "}
            <span className="bg-brand-gradient bg-clip-text text-transparent">Pipeline.</span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mt-4">
            Track deals from prospect to close
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/pipeline/new" className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent/50 px-4 py-2.5">
            <Filter className="h-4 w-4 mr-2" />
            Filter
          </Link>
          <Link href="/dashboard/deals/new" className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-lg hover:-translate-y-1 px-6 py-2.5 shadow-sm">
            <Plus className="h-4 w-4 mr-2" />
            New Deal
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-foreground">{wonValue > 0 ? formatMoney(wonValue) : "$0"}</div>
          <p className="text-xs text-muted-foreground">Total Won</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-foreground">{totalPipelineValue > 0 ? formatMoney(totalPipelineValue) : "$0"}</div>
          <p className="text-xs text-muted-foreground">Pipeline Value</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-primary">{openDealsCount + totalWon}</div>
          <p className="text-xs text-muted-foreground">Total Deals</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-foreground">{winRate}%</div>
          <p className="text-xs text-muted-foreground">Win Rate</p>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="border border-input bg-card rounded-3xl shadow-sm">
        <div className="p-6 border-b border-input">
          <h3 className="text-lg font-semibold text-foreground">
            {activePipeline?.name || "Sales Pipeline"}
          </h3>
          <p className="text-xs text-muted-foreground">
            {loading
              ? "Loading..."
              : `${deals.filter((d) => d.closedAt).length} deals total`}
          </p>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
            </div>
          ) : activePipeline ? (
            <div className="overflow-x-auto">
              <div className="flex gap-4 pb-6">
                {activePipeline.stages.map((stage) => {
                  const stageDeals = stageData[stage.id]?.deals || [];
                  const stageValue = stageData[stage.id]?.value || 0;

                  return (
                    <div
                      key={stage.id}
                      className="min-w-[280px] max-w-[300px]"
                    >
                      <div className="bg-muted/30 rounded-lg p-3 mb-3 border border-input">
                        <div className="flex items-center justify-between">
                          <h3 className="font-medium text-sm text-foreground">{stage.name}</h3>
                          <span className="text-xs text-muted-foreground">{stageDeals.length}</span>
                        </div>
                        <div className="mt-2">
                          {stage.isClosedWon ? (
                            <div className="bg-success/15 border border-success/30 rounded-lg p-3 text-center">
                              <p className="font-semibold text-success">Won</p>
                            </div>
                          ) : stage.isClosedLost ? (
                            <div className="bg-destructive/15 border border-destructive/30 rounded-lg p-3 text-center">
                              <p className="font-semibold text-destructive">Lost</p>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {stageDeals.map((deal, i) => (
                                <div
                                  key={deal.id}
                                  className="border border-input rounded-lg p-2 bg-card"
                                >
                                  <p className="font-medium text-sm text-foreground truncate">
                                    {deal.name}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    {deal.currency}{" "}
                                    {Number(deal.value).toLocaleString()}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <Layers className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold mb-2">No pipeline found</h3>
              <p className="text-muted-foreground mb-4">
                Create your first pipeline to get started
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}