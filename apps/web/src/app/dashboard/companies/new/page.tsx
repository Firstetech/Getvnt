"use client";
export const dynamic = 'force-dynamic';

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Building2 } from "lucide-react";

export default function NewCompanyPage() {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    website: "",
    industry: "",
    size: "",
    location: "",
  });

  const update = (key: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    window.location.href = "/dashboard/companies";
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
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
          Add Company
        </h1>
        <p className="text-base text-muted-foreground mt-2">Create a new company record.</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="border border-input bg-card rounded-3xl shadow-sm p-6 space-y-5 max-w-2xl"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { key: "name" as const, label: "Company name", placeholder: "Acme Corp", required: true },
            { key: "website" as const, label: "Website", placeholder: "acme-corp.com", required: false },
            { key: "industry" as const, label: "Industry", placeholder: "Software", required: false },
            { key: "size" as const, label: "Company size", placeholder: "11-50", required: false },
            { key: "location" as const, label: "Location", placeholder: "San Francisco, CA", required: false },
          ].map((field) => (
            <div key={field.key} className="space-y-1.5">
              <label className="text-sm font-medium">{field.label}</label>
              <input
                required={field.required}
                value={form[field.key]}
                onChange={(e) => update(field.key, e.target.value)}
                placeholder={field.placeholder}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            <Building2 className="h-4 w-4" />
            {saving ? "Saving..." : "Create Company"}
          </button>
          <Link
            href="/dashboard/companies"
            className="inline-flex items-center justify-center rounded-lg border border-input bg-background px-6 py-2.5 text-sm font-semibold hover:bg-accent/50"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
