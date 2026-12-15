"use client";
// Force dynamic rendering for client components
export const dynamic = 'force-dynamic';
import Link from "next/link";
import { useState, useEffect } from "react";
import { Building, Users, Mail, Shield, Filter, Search, Plus } from "lucide-react";
import { api } from "@/lib/api-client";

interface Company {
  id: string;
  name: string;
  domain: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  industry: string | null;
  size: string | null;
  status: string;
  createdAt: string;
  _count: { contacts: number };
}

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    api<{ companies: Company[] }>("/api/companies?pageSize=200")
      .then((data) => setCompanies(data.companies))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filteredCompanies = companies.filter((company) =>
    company.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (company.domain || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (company.industry || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.05] max-w-3xl">
            Your{" "}
            <span className="bg-brand-gradient bg-clip-text text-transparent">
              Network.
            </span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mt-4">
            Manage your business relationships
          </p>
        </div>
        <Link href="/dashboard/companies/new" className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-lg hover:-translate-y-1 px-6 py-2.5 shadow-sm">
          <Plus className="h-4 w-4 mr-2" />
          Add Company
        </Link>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-foreground">{companies.length}</div>
          <p className="text-xs text-muted-foreground">Total Companies</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-success">
            {companies.filter((c) => c.status === "customer").length}
          </div>
          <p className="text-xs text-muted-foreground">Customers</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-warning">
            {companies.filter((c) => c.status === "prospect").length}
          </div>
          <p className="text-xs text-muted-foreground">Prospects</p>
        </div>
        <div className="border border-input bg-card rounded-3xl p-6 shadow-sm">
          <div className="text-2xl font-bold text-foreground">
            {companies.reduce((sum, c) => sum + (c._count?.contacts ?? 0), 0)}
          </div>
          <p className="text-xs text-muted-foreground">Total Contacts</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search companies..."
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

      {/* Companies List */}
      <div className="border border-input bg-card rounded-3xl shadow-sm">
        <div className="p-6 border-b border-input">
          <h2 className="text-lg font-semibold text-foreground">All Companies</h2>
          <p className="text-xs text-muted-foreground">{filteredCompanies.length} companies in your pipeline</p>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
            </div>
          ) : filteredCompanies.length === 0 ? (
            <div className="text-center py-12">
              <Building className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold mb-2">No companies found</h3>
              <p className="text-muted-foreground mb-4">
                {searchTerm ? "Try adjusting your search terms" : "Get started by adding your first company"}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredCompanies.map((company) => (
                <Link
                  key={company.id}
                  href={`/dashboard/companies/${company.id}`}
                  className="flex items-center justify-between p-4 border border-input rounded-lg hover:bg-accent/30 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h3 className="font-semibold text-foreground">{company.name}</h3>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                          company.status === "customer"
                            ? "bg-success/15 text-success"
                            : company.status === "prospect"
                            ? "bg-warning/15 text-warning"
                            : "border border-input bg-background text-muted-foreground"
                        }`}
                      >
                        {company.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                      {company.domain && <span>{company.domain}</span>}
                      {company.industry && <span>{company.industry}</span>}
                      <span>{company._count?.contacts ?? 0} contacts</span>
                    </div>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">
                    {new Date(company.createdAt).toLocaleDateString()}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}