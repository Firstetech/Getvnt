"use client";
export const dynamic = 'force-dynamic';
import { useState, useEffect, useRef } from "react";
import { Shield, Phone, Mail, Filter, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api-client";

interface Lead {
  id: string;
  fullName: string;
  email: string;
  company?: string;
  phone?: string;
  jobTitle?: string;
  leadSource: string;
  leadStatus: string;
  leadScore: number;
  qualificationCategory: "hot" | "warm" | "cold";
  createdAt: string;
}

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchLeads();
  }, []);

  const fetchLeads = async () => {
    try {
      const data = await api<{ leads: Lead[] }>("/api/leads?pageSize=200");
      setLeads(data.leads || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch leads");
    } finally {
      setLoading(false);
    }
  };

  const importCsv = async (file: File) => {
    setError("");
    setNotice("");
    try {
      const csv = await file.text();
      const result = await api<{ created: number; duplicates: number; errors: string[] }>("/api/leads/import", {
        method: "POST",
        body: JSON.stringify({ csv }),
      });
      setNotice(`Imported ${result.created} lead(s)${result.duplicates ? `, ${result.duplicates} possible duplicate(s)` : ""}${result.errors.length ? `, ${result.errors.length} row error(s)` : ""}.`);
      await fetchLeads();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "new": return "outline";
      case "contacted": return "secondary";
      case "qualified": return "success";
      case "unqualified": return "destructive";
      default: return "outline";
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-success";
    if (score >= 50) return "text-warning";
    return "text-muted-foreground";
  };

  const filteredLeads = leads.filter(lead =>
    lead.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    lead.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (lead.company || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.05] max-w-3xl">
            Prospect. Nurture. Win.{" "}
            <span className="bg-brand-gradient bg-clip-text text-transparent">
              Every Lead.
            </span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mt-4">
            Manage and track potential customers
          </p>
        </div>
        <Button className="rounded-lg px-6 py-2.5" onClick={() => (window.location.href = "/dashboard/leads/new")}>
          <Shield className="h-4 w-4 mr-2" />
          Add Lead
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>
      )}
      {notice && (
        <div className="rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">{notice}</div>
      )}

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-foreground">{leads.length}</div>
          <p className="text-xs text-muted-foreground">Total Leads</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-success">
            {leads.filter(l => l.qualificationCategory === "hot").length}
          </div>
          <p className="text-xs text-muted-foreground">Hot Leads</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-warning">
            {leads.filter(l => l.qualificationCategory === "warm").length}
          </div>
          <p className="text-xs text-muted-foreground">Warm Leads</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-foreground">
            {leads.filter(l => l.leadStatus === "new").length}
          </div>
          <p className="text-xs text-muted-foreground">New</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search leads..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 rounded-lg"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="rounded-lg px-6 py-2.5">
            <Filter className="h-4 w-4 mr-2" />
            Filter
          </Button>
        </div>
      </div>

      {/* Leads Table */}
      <div className="border border-input bg-card rounded-3xl shadow-sm">
        <div className="p-6 border-b border-input">
          <h3 className="text-lg font-semibold text-foreground">All Leads</h3>
          <p className="text-xs text-muted-foreground">{filteredLeads.length} leads in your pipeline</p>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
            </div>
          ) : filteredLeads.length === 0 ? (
            <div className="text-center py-12">
              <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold mb-2">No leads found</h3>
              <p className="text-muted-foreground mb-4">
                {searchTerm ? "Try adjusting your search terms" : "Get started by adding your first lead"}
              </p>
              <Button variant="outline" className="rounded-lg px-6 py-2.5" onClick={() => fileRef.current?.click()}>
                Import Leads
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void importCsv(file);
                  e.target.value = "";
                }}
              />
            </div>
          ) : (
            <div className="space-y-4">
              {filteredLeads.map((lead) => (
                <div key={lead.id} className="border border-input rounded-lg p-4 hover:bg-accent/30 transition-colors cursor-pointer" onClick={() => (window.location.href = `/dashboard/leads/${lead.id}`)}>
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold text-foreground">{lead.fullName}</h3>
                        <Badge variant={getStatusColor(lead.leadStatus)}>
                          {lead.leadStatus.charAt(0).toUpperCase() + lead.leadStatus.slice(1)}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>{lead.email}</span>
                        {lead.company && <span>{lead.company}</span>}
                        {lead.jobTitle && <span>{lead.jobTitle}</span>}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>Score: <span className={getScoreColor(lead.leadScore)}>{lead.leadScore}</span></span>
                        <span>Source: {lead.leadSource.replace("_", " ")}</span>
                      </div>
                    </div>
                    <div className="text-right text-xs text-muted-foreground">
                      {new Date(lead.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}