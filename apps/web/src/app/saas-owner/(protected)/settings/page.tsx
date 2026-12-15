"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Save, Shield, Globe, Users, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, Field, inputClass, ErrorText, Loading, Notice } from "@/components/saas-owner/ui";

interface Settings {
  platformName: string;
  platformSlug: string;
  supportEmail: string;
  billingProvider: string;
  stripePublishableKey: string;
  allowPublicRegistration: boolean;
  maintenanceMode: boolean;
  sessionHours: number;
  passwordMinLength: number;
  passwordRequireUppercase: boolean;
  passwordRequireLowercase: boolean;
  passwordRequireNumbers: boolean;
  passwordRequireSymbols: boolean;
  landingSettings: Record<string, unknown>;
  loginBranding: Record<string, unknown>;
}

const BILLING_PROVIDERS = ["stripe", "paystack", "paytm", "razorpay", "manual"];

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    api<{ settings: Settings }>("/api/saas-owner/settings")
      .then((data) => setSettings(data.settings))
      .catch((e) => setError(e.message || "Failed to load settings"))
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      await api("/api/saas-owner/settings", { method: "PATCH", body: JSON.stringify(settings) });
      setNotice("Settings saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const updateField = (key: keyof Settings, value: unknown) => {
    setSettings((prev) => prev ? { ...prev, [key]: value } : null);
  };

  if (loading) return <div className="p-6"><Loading /></div>;

  if (!settings) return <div className="p-6">No settings available</div>;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Settings"
        description="Configure global platform settings and policies."
        actions={
          <>
            <Button variant="outline" onClick={() => window.location.reload()}>
              <RefreshCw className="mr-2 h-4 w-4" /> Refresh
            </Button>
            <Button onClick={save} disabled={saving}>
              <Save className="mr-2 h-4 w-4" /> Save all
            </Button>
          </>
        }
      />

      {error && <ErrorText>{error}</ErrorText>}
      {notice && <Notice tone="success">{notice}</Notice>}

      <Card>
        <CardContent className="pt-6 space-y-4">
          <h3 className="text-lg font-medium mb-3">Platform Identity</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Platform name">
              <input className={inputClass} value={settings.platformName} onChange={(e) => updateField("platformName", e.target.value)} />
            </Field>
            <Field label="Platform slug">
              <input className={inputClass} value={settings.platformSlug} onChange={(e) => updateField("platformSlug", e.target.value)} />
            </Field>
            <Field label="Support email">
              <input type="email" className={inputClass} value={settings.supportEmail} onChange={(e) => updateField("supportEmail", e.target.value)} />
            </Field>
            <Field label="Billing provider">
              <select className={inputClass} value={settings.billingProvider} onChange={(e) => updateField("billingProvider", e.target.value)}>
                {["None", ...BILLING_PROVIDERS].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6 space-y-4">
          <h3 className="text-lg font-medium mb-3">Session & Security</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Session duration (hours)">
              <input type="number" min={1} max={168} className={inputClass} value={settings.sessionHours} onChange={(e) => updateField("sessionHours", Number(e.target.value))} />
            </Field>
            <Field label="Password policy">
              <p className="text-xs text-muted-foreground mb-2">Minimum {settings.passwordMinLength} characters</p>
            </Field>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6 space-y-4">
          <h3 className="text-lg font-medium mb-3">Platform Behavior</h3>
          <div className="flex flex-col gap-3">
            <Field label="Allow public registration">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={settings.allowPublicRegistration} onChange={(e) => updateField("allowPublicRegistration", e.target.checked)} />
                Enable registration page
              </label>
            </Field>
            <Field label="Maintenance mode">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={settings.maintenanceMode} onChange={(e) => updateField("maintenanceMode", e.target.checked)} />
                Site in maintenance mode
              </label>
            </Field>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}