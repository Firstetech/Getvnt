"use client";
export const dynamic = 'force-dynamic';
import Link from "next/link";
import { useState, useEffect } from "react";
import { Shield, Phone, Mail, Filter, Search } from "lucide-react";
import { api } from "@/lib/api-client";

interface Deal {
  id: string;
  name: string;
  value: number;
  probability: number;
  stage: string;
  contactId: string;
  leadId?: string;
  closeDate: string | null;
  createdAt: string;
  currency: string;
  contact: { name: string } | null;
}

const STAGE_ORDER = ["prospecting", "qualified", "proposal", "negotiation", "closed-won", "closed-lost"] as const;

const STAGE_COLORS: Record<string, string> = {
  prospecting: "bg-input",
  qualified: "bg-purple-500",
  proposal: "bg-blue-500",
  negotiation: "bg-warning",
  "closed-won": "bg-success",
  "closed-lost": "bg-destructive",
};

export default function DealsPage() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    api<{ deals: Deal[] }>("/api/deals?pageSize=200")
      .then((data) => setDeals(data.deals))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const getStageColor = (stage: string) => STAGE_COLORS[stage] ?? "bg-muted";

  const totalPipeline = deals
    .filter((d) => d.stage !== "closed-won" && d.stage !== "closed-lost")
    .reduce((sum, d) => sum + (d.value * d.probability / 100), 0);

  const filteredDeals = deals.filter((deal) =>
    deal.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.05] max-w-3xl">
            Prospect. Negotiate. Win.{" "}
            <span className="bg-brand-gradient bg-clip-text text-transparent">
              Every Deal.
            </span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mt-4">
            Track your sales pipeline and deals
          </p>
        </div>
        <Link href="/dashboard/deals/new" className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-lg hover:-translate-y-1 px-6 py-2.5 shadow-sm">
          <Shield className="h-4 w-4 mr-2" />
          New Deal
        </Link>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-foreground">
            {deals.length > 0
              ? deals
                  .filter((d) => d.stage !== "closed-won" && d.stage !== "closed-lost")
                  .reduce((sum, d) => sum + d.value, 0)
                  .toLocaleString()
              : "$0"}
          </div>
          <p className="text-xs text-muted-foreground">Pipeline Value</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-success">
            {deals.filter((d) => d.stage === "closed-won").length}
          </div>
          <p className="text-xs text-muted-foreground">Closed Won</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-foreground">{deals.length}</div>
          <p className="text-xs text-muted-foreground">Total Deals</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-warning">
            {deals.filter((d) => d.stage !== "closed-won" && d.stage !== "closed-lost").length}
          </div>
          <p className="text-xs text-muted-foreground">Open Deals</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search deals..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-2.5 border border-input rounded-lg bg-background text-foreground text-sm w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          />
        </div>
        <button className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent/50 px-6 py-2.5">
          <Filter className="h-4 w-4 mr-2" />
          Filter
        </button>
      </div>

      {/* Deals Kanban */}
      <div className="border border-input bg-card rounded-3xl shadow-sm">
        <div className="p-6 border-b border-input">
          <h2 className="text-lg font-semibold text-foreground">Deal Pipeline</h2>
          <p className="text-xs text-muted-foreground">Drag deals between stages to update progress</p>
        </div>
        <div className="p-6">
          <div className="grid gap-4 md:grid-cols-6">
            {STAGE_ORDER.map((stage) => (
              <div key={stage} className="border border-input rounded-lg p-3">
                <h3 className="font-medium text-sm mb-2 capitalize text-foreground">{stage.replace("-", " ")}</h3>
                <div className="space-y-2">
                  {filteredDeals.filter((d) => d.stage === stage).map((deal) => (
                    <Link
                      key={deal.id}
                      href={`/dashboard/deals/${deal.id}`}
                      className="flex items-center justify-between p-2 border border-input rounded bg-background hover:bg-accent/30 transition-colors"
                    >
                      <div>
                        <p className="font-medium text-sm text-foreground truncate">{deal.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {deal.contact?.name ?? "—"}
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground">{deal.probability}%</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}