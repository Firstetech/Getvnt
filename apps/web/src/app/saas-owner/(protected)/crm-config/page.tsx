"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Save, Users, Tag, Target, TrendingUp, Calendar as CalendarIcon, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, Field, inputClass, ErrorText, Loading, Notice } from "@/components/saas-owner/ui";

interface CrmConfig {
  pipelineName: string;
  stageNames: string[];
  leadStatusOptions: string[];
  leadSources: string[];
  contactFields: string[];
  emailTemplates: Record<string, string>;
  defaultCurrency: string;
  dateFormat: string;
  timeFormat: string;
  numbersFormat: string;
}

const DEFAULTS: CrmConfig = {
  pipelineName: "Sales Pipeline",
  stageNames: ["Qualified", "Proposal", "Negotiation", "Closed Won", "Closed Lost"],
  leadStatusOptions: ["New", "Contacted", "Qualified", "Converted", "Disqualified"],
  leadSources: ["Website", "Referral", "Partner", "Event", "Paid Ads"],
  contactFields: ["Company", "Job Title", "Phone", "LinkedIn"],
  emailTemplates: {
    leadContact: "Hello {firstName},\n\nThank you for reaching out to us about {product}. I'd like to schedule a brief call to discuss your needs.\n\nBest regards",
    dealWon: "Congratulations on your purchase, {firstName}! We're excited to have you on board.",
    followUp: "Hi {firstName},\n\nJust following up on our recent conversation about {product}. Let me know if you have any questions.",
  },
  defaultCurrency: "USD",
  dateFormat: "MM/DD/YYYY",
  timeFormat: "12h",
  numbersFormat: "1.000.00",
};

export default function CrmConfigPage() {
  const [config, setConfig] = useState<CrmConfig>(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    api<{ config: CrmConfig }>("/api/saas-owner/config/crm")
      .then((data) => setConfig({ ...DEFAULTS, ...data.config }))
      .catch(() => {
        // No config yet, use defaults
      })
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await api("/api/saas-owner/config/crm", { method: "PATCH", body: JSON.stringify(config) });
      setNotice("CRM configuration saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const updateField = (key: keyof CrmConfig, value: unknown) => {
    if (typeof value === "string" && key !== "stageNames" && key !== "leadStatusOptions" && key !== "leadSources" && key !== "contactFields" && key !== "emailTemplates") {
      setConfig((prev) => ({ ...prev, [key]: value }));
    } else if (Array.isArray(value)) {
      setConfig((prev) => ({ ...prev, [key]: value }));
    }
  };

  const updateArrayField = (key: keyof CrmConfig, value: string) => {
    setConfig((prev) => ({ ...prev, [key]: (prev[key] as string[]).filter(v => v) as string[] }));
  };

  if (loading) return <div className="p-6"><Loading /></div>;

  return (
    <div className="space-y-6">
      <PageHeader
        title="CRM Configuration"
        description="Configure CRM pipeline stages, lead options, and default settings."
        actions={
          <>
            <Button variant="outline" onClick={() => window.location.reload()}>
              <RefreshCw className="mr-2 h-4 w-4" /> Refresh
            </Button>
            <Button onClick={save} disabled={saving}>
              <Save className="mr-2 h-4 w-4" /> Save configuration
            </Button>
          </>
        }
      />

      {error && <ErrorText>{error}</ErrorText>}
      {notice && <Notice tone="success">{notice}</Notice>}

      <Card>
        <CardContent className="pt-6 space-y-4">
          <h3 className="text-lg font-medium mb-3">Pipeline Settings</h3>
          <Field label="Pipeline name">
            <input className={inputClass} value={config.pipelineName} onChange={(e) => updateField("pipelineName", e.target.value)} />
          </Field>
          <Field label="Sales stages (one per line)">
            <textarea
              className={inputClass}
              rows={5}
              value={config.stageNames.join("\n")}
              onChange={(e) => updateField("stageNames", e.target.value.split("\n").map(s => s.trim()).filter(s => s))}
            />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6 space-y-4">
          <h3 className="text-lg font-medium mb-3">Lead Management</h3>
          <Field label="Lead status options (one per line)">
            <textarea
              className={inputClass}
              rows={4}
              value={config.leadStatusOptions.join("\n")}
              onChange={(e) => updateField("leadStatusOptions", e.target.value.split("\n").map(s => s.trim()).filter(s => s))}
            />
          </Field>
          <Field label="Lead sources (one per line)">
            <textarea
              className={inputClass}
              rows={4}
              value={config.leadSources.join("\n")}
              onChange={(e) => updateField("leadSources", e.target.value.split("\n").map(s => s.trim()).filter(s => s))}
            />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6 space-y-4">
          <h3 className="text-lg font-medium mb-3">Contact Fields</h3>
          <Field label="Custom fields (one per line)">
            <textarea
              className={inputClass}
              rows={4}
              value={config.contactFields.join("\n")}
              onChange={(e) => updateField("contactFields", e.target.value.split("\n").map(s => s.trim()).filter(s => s))}
            />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6 space-y-4">
          <h3 className="text-lg font-medium mb-3">Formatting</h3>
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Default currency">
              <input maxLength={3} className={inputClass} value={config.defaultCurrency} onChange={(e) => updateField("defaultCurrency", e.target.value.toUpperCase())} />
            </Field>
            <Field label="Date format">
              <select className={inputClass} value={config.dateFormat} onChange={(e) => updateField("dateFormat", e.target.value)}>
                <option value="MM/DD/YYYY">MM/DD/YYYY (US)</option>
                <option value="DD/MM/YYYY">DD/MM/YYYY (EU)</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
              </select>
            </Field>
            <Field label="Time format">
              <select className={inputClass} value={config.timeFormat} onChange={(e) => updateField("timeFormat", e.target.value)}>
                <option value="12h">12-hour</option>
                <option value="24h">24-hour</option>
              </select>
            </Field>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}