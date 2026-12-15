"use client";
export const dynamic = 'force-dynamic';

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Building2, DollarSign, Calendar, Layers } from "lucide-react";

const demoDeals: Record<string, { name: string; company: string; value: string; stage: string; closeDate: string }> = {
  "1": { name: "Acme Corp — Annual Plan", company: "Acme Corp", value: "$48,000", stage: "Negotiation", closeDate: "2026-12-20" },
  "2": { name: "Tech Solutions — Pro Upgrade", company: "Tech Solutions", value: "$12,000", stage: "Proposal", closeDate: "2026-12-15" },
  "3": { name: "Global Systems — Enterprise", company: "Global Systems", value: "$96,000", stage: "Qualified", closeDate: "2027-01-10" },
};

export default function DealDetailPage() {
  const params = useParams<{ id: string }>();
  const deal =
    demoDeals[params.id] ?? {
      name: `Deal #${params.id}`,
      company: "—",
      value: "$0",
      stage: "New",
      closeDate: "—",
    };

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/deals"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Deals
      </Link>

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">{deal.name}</h1>
          <p className="text-base text-muted-foreground mt-1">{deal.company}</p>
        </div>
        <span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium bg-primary/10 text-primary">
          {deal.stage}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Value", value: deal.value, Icon: DollarSign },
          { label: "Company", value: deal.company, Icon: Building2 },
          { label: "Stage", value: deal.stage, Icon: Layers },
          { label: "Close date", value: deal.closeDate, Icon: Calendar },
        ].map((item) => (
          <div key={item.label} className="border border-input bg-card rounded-3xl shadow-sm p-6">
            <item.Icon className="h-5 w-5 text-primary mb-3" />
            <div className="text-lg font-bold text-foreground">{item.value}</div>
            <p className="text-xs text-muted-foreground mt-1">{item.label}</p>
          </div>
        ))}
      </div>

      <div className="border border-input bg-card rounded-3xl shadow-sm p-6 space-y-3">
        <h2 className="text-lg font-semibold text-foreground">Notes</h2>
        <p className="text-sm text-muted-foreground">
          Activity and notes for this deal will appear here.
        </p>
      </div>
    </div>
  );
}
