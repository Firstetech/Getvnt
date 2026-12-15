"use client";
export const dynamic = 'force-dynamic';

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Globe, MapPin, Factory, Users } from "lucide-react";

const demoCompanies: Record<string, { name: string; website: string; industry: string; size: string; location: string }> = {
  "1": { name: "Acme Corp", website: "acme-corp.com", industry: "Software", size: "51-200", location: "San Francisco, CA" },
  "2": { name: "Tech Solutions", website: "tech-solutions.io", industry: "IT Services", size: "11-50", location: "Austin, TX" },
  "3": { name: "Global Systems", website: "globalsys.com", industry: "Consulting", size: "201-500", location: "New York, NY" },
};

export default function CompanyDetailPage() {
  const params = useParams<{ id: string }>();
  const company =
    demoCompanies[params.id] ?? {
      name: `Company #${params.id}`,
      website: "—",
      industry: "—",
      size: "—",
      location: "—",
    };

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/companies"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Companies
      </Link>

      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">{company.name}</h1>
        <p className="text-base text-muted-foreground mt-1">{company.industry}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="border border-input bg-card rounded-3xl shadow-sm p-6 space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Company details</h2>
          <div className="flex items-center gap-3 text-sm">
            <Globe className="h-4 w-4 text-muted-foreground" />
            <span className="text-foreground">{company.website}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Factory className="h-4 w-4 text-muted-foreground" />
            <span className="text-foreground">{company.industry}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span className="text-foreground">{company.size} employees</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <MapPin className="h-4 w-4 text-muted-foreground" />
            <span className="text-foreground">{company.location}</span>
          </div>
        </div>

        <div className="border border-input bg-card rounded-3xl shadow-sm p-6 space-y-3">
          <h2 className="text-lg font-semibold text-foreground">Contacts & deals</h2>
          <p className="text-sm text-muted-foreground">
            Contacts and deals associated with this company will appear here.
          </p>
        </div>
      </div>
    </div>
  );
}
