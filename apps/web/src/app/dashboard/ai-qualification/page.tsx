"use client";
export const dynamic = 'force-dynamic';
import { useState, useEffect } from "react";
import { Brain, Sparkles, Shield, TrendingUp, Star, Clock } from "lucide-react";
import { api } from "@/lib/api-client";

interface Lead {
  id: string;
  fullName: string;
  email: string | null;
  leadScore: number;
  qualificationCategory: "hot" | "warm" | "cold";
  qualificationReason: string | null;
  createdAt: string;
}

export default function AIQualificationPage() {
  const [hotLeads, setHotLeads] = useState<Lead[]>([]);
  const [warmLeads, setWarmLeads] = useState<Lead[]>([]);
  const [coldLeads, setColdLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    api<{ leads: Lead[] }>("/api/leads?pageSize=200")
      .then((data) => {
        const leads = data.leads;
        setHotLeads(leads.filter((l) => l.qualificationCategory === "hot"));
        setWarmLeads(leads.filter((l) => l.qualificationCategory === "warm"));
        setColdLeads(leads.filter((l) => l.qualificationCategory === "cold"));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const runQualification = async () => {
    setProcessing(true);
    try {
      await api("/api/ai/qualify", { method: "POST" });
      // Re-fetch leads
      await api<{ leads: Lead[] }>("/api/leads?pageSize=200")
        .then((data) => {
          const leads = data.leads;
          setHotLeads(leads.filter((l) => l.qualificationCategory === "hot"));
          setWarmLeads(leads.filter((l) => l.qualificationCategory === "warm"));
          setColdLeads(leads.filter((l) => l.qualificationCategory === "cold"));
        });
    } catch {}
    setProcessing(false);
  };

  const avgScore =
    [...hotLeads, ...warmLeads, ...coldLeads].reduce((sum, l) => sum + l.leadScore, 0) /
    (hotLeads.length + warmLeads.length + coldLeads.length || 1);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.05] max-w-3xl">
            AI-Powered{" "}
            <span className="bg-brand-gradient bg-clip-text text-transparent">
              Intelligence.
            </span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mt-4">
            AI-powered lead scoring and qualification insights
          </p>
        </div>
        <button
          onClick={runQualification}
          disabled={processing}
          className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-lg hover:-translate-y-1 px-6 py-2.5 shadow-sm"
        >
          <Brain className="h-4 w-4 mr-2" />
          {processing ? "Qualifying…" : "Run Qualification"}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-success">{hotLeads.length}</div>
          <p className="text-xs text-muted-foreground">Hot Leads</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-warning">
            {warmLeads.length + coldLeads.length}
          </div>
          <p className="text-xs text-muted-foreground">Warm + Cold Leads</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-primary">{avgScore.toFixed(0)}%</div>
          <p className="text-xs text-muted-foreground">Avg Confidence</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-foreground">
            {(hotLeads.length + warmLeads.length + coldLeads.length).toLocaleString()}
          </div>
          <p className="text-xs text-muted-foreground">Total Leads</p>
        </div>
      </div>

      {/* Hot Leads */}
      <div className="border border-input bg-card rounded-3xl shadow-sm">
        <div className="p-6 border-b border-input">
          <h2 className="text-lg font-semibold text-foreground">Hot Leads (Score: 80-100)</h2>
          <p className="text-xs text-muted-foreground">
            High priority leads requiring immediate attention
          </p>
        </div>
        <div className="p-6 space-y-4">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
            </div>
          ) : hotLeads.length === 0 ? (
            <div className="text-center py-12">
              <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold mb-2">No hot leads at the moment</h3>
              <p className="text-muted-foreground">All leads have been nurtured or qualified.</p>
            </div>
          ) : (
            hotLeads.map((lead) => (
              <div
                key={lead.id}
                className="border border-input rounded-lg p-4 hover:bg-accent/30 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Shield className="h-4 w-4 text-success" />
                      <h3 className="font-semibold text-foreground">{lead.fullName}</h3>
                      <span className="text-2xl font-bold text-success">{lead.leadScore}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">{lead.email}</p>
                    <div className="bg-muted/20 rounded-lg p-3 border border-input">
                      <p className="text-sm font-medium text-foreground">AI Note:</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {lead.qualificationReason || "Qualified based on profile and fit."}
                      </p>
                    </div>
                  </div>
                  <button className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-success text-success-foreground hover:bg-success/90 px-4 py-2.5">
                    Contact
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}