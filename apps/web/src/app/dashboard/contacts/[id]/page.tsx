"use client";
export const dynamic = 'force-dynamic';

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Mail, Phone, Building, Briefcase } from "lucide-react";

const demoContacts: Record<string, { name: string; email: string; phone: string; company: string; jobTitle: string; status: string }> = {
  "1": { name: "John Doe", email: "john.doe@acme-corp.com", phone: "+1-555-0100", company: "Acme Corp", jobTitle: "CEO", status: "hot" },
  "2": { name: "Jane Smith", email: "jane.smith@tech-solutions.io", phone: "+1-555-0200", company: "Tech Solutions", jobTitle: "CTO", status: "hot" },
  "3": { name: "Mike Johnson", email: "mike.j@acme-corp.com", phone: "+1-555-0101", company: "Acme Corp", jobTitle: "Sales Manager", status: "warm" },
  "4": { name: "Sarah Williams", email: "sarah.w@globalsys.com", phone: "+1-555-0300", company: "Global Systems", jobTitle: "Operations Lead", status: "cold" },
  "5": { name: "David Brown", email: "david.b@acme-corp.com", phone: "+1-555-0102", company: "Acme Corp", jobTitle: "Marketing Director", status: "hot" },
};

export default function ContactDetailPage() {
  const params = useParams<{ id: string }>();
  const contact =
    demoContacts[params.id] ?? {
      name: `Contact #${params.id}`,
      email: "unknown@example.com",
      phone: "—",
      company: "—",
      jobTitle: "—",
      status: "cold",
    };

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/contacts"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Contacts
      </Link>

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
            {contact.name}
          </h1>
          <p className="text-base text-muted-foreground mt-1">{contact.jobTitle} · {contact.company}</p>
        </div>
        <span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium bg-primary/10 text-primary">
          {contact.status}
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="border border-input bg-card rounded-3xl shadow-sm p-6 space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Details</h2>
          <div className="flex items-center gap-3 text-sm">
            <Mail className="h-4 w-4 text-muted-foreground" />
            <span className="text-foreground">{contact.email}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Phone className="h-4 w-4 text-muted-foreground" />
            <span className="text-foreground">{contact.phone}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Building className="h-4 w-4 text-muted-foreground" />
            <span className="text-foreground">{contact.company}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Briefcase className="h-4 w-4 text-muted-foreground" />
            <span className="text-foreground">{contact.jobTitle}</span>
          </div>
        </div>

        <div className="border border-input bg-card rounded-3xl shadow-sm p-6 space-y-3">
          <h2 className="text-lg font-semibold text-foreground">Activity</h2>
          <p className="text-sm text-muted-foreground">
            No recent activity yet. Activities, notes and deals linked to this contact will show here.
          </p>
        </div>
      </div>
    </div>
  );
}
