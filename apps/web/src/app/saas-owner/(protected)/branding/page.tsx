"use client";
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState, useRef } from "react";
import { RefreshCw, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { PageHeader, ErrorText, Notice, inputClass } from "@/components/saas-owner/ui";
import { BrandLogo } from "@/lib/brand/BrandLogo";

interface BrandingRow {
  platformName: string;
  logoLightUrl: string | null;
  logoDarkUrl: string | null;
  faviconUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  headingFont: string;
  bodyFont: string;
  landingSettings: { [key: string]: string };
  loginBranding: { [key: string]: string };
}

const DEFAULTS: Partial<BrandingRow> = {
  platformName: "GETVNT Platform",
  primaryColor: "#3B82F6",
  secondaryColor: "#64748B",
  accentColor: "#1E40AF",
  headingFont: "Inter",
  bodyFont: "Inter",
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function BrandingPage() {
  const [branding, setBranding] = useState<Partial<BrandingRow>>(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    api<{ settings: BrandingRow }>("/api/saas-owner/branding")
      .then((data) => setBranding({ ...DEFAULTS, ...data.settings }))
      .catch((e) => setError(e.message || "Failed to load branding"))
      .finally(() => setLoading(false));
  }, []);

  const logoField = (
    label: string,
    value: string | null | undefined,
    onChange: (v: string | null | undefined) => void,
    previewLight = false
  ) => (
    <div className="space-y-2">
      <label className="text-sm font-medium">{label}</label>
      <div
        className={`flex h-24 items-center justify-center rounded-lg border border-input p-3 ${
          previewLight ? "bg-white" : "bg-slate-900"
        }`}
      >
        <BrandLogo variant={previewLight ? "light" : "dark"} size="xl" />
      </div>
      <div className="flex items-center gap-2">
        <input
          type="file"
          accept="image/png,image/jpeg,image/svg+xml,image/webp,image/x-icon"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (file) {
              const dataUrl = await readFileAsDataUrl(file);
              onChange(dataUrl);
            }
            e.target.value = "";
          }}
          className="text-sm"
        />
        <input
          type="text"
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value || null)}
          placeholder="or paste image URL"
          className={inputClass}
        />
      </div>
    </div>
  );

  const handleColor = (field: keyof typeof DEFAULTS & keyof BrandingRow, value: string) =>
    setBranding((prev) => ({ ...prev, [field]: value }));

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await api("/api/saas-owner/branding", {
        method: "PATCH",
        body: JSON.stringify(branding),
      });
      setNotice("Branding saved successfully");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const reset = () => setBranding(DEFAULTS);

  if (loading) return <div className="p-6">Loading branding...</div>;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Branding"
        description="Customize the look and feel across your entire platform."
        actions={
          <>
            <Button variant="outline" onClick={() => window.location.reload()}>
              <RefreshCw className="mr-2 h-4 w-4" /> Refresh
            </Button>
            <Button onClick={save} disabled={saving}>
              <Save className="mr-2 h-4 w-4" /> Save branding
            </Button>
          </>
        }
      />

      {error && <ErrorText>{error}</ErrorText>}
      {notice && <Notice tone="success">{notice}</Notice>}

      <Card>
        <CardHeader>
          <CardTitle>Live Preview</CardTitle>
          <CardDescription>Changes apply instantly across the whole platform.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center justify-center rounded-lg border border-input bg-white p-6">
              <BrandLogo variant="light" size="xl" />
            </div>
            <div className="flex items-center justify-center rounded-lg border border-input bg-slate-900 p-6">
              <BrandLogo variant="dark" size="xl" />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span
              className="rounded-md px-3 py-1.5 text-sm font-medium text-primary-foreground"
              style={{ backgroundColor: branding.primaryColor ?? "#3B82F6" }}
            >
              Primary
            </span>
            <span
              className="rounded-md px-3 py-1.5 text-sm font-medium text-white"
              style={{ backgroundColor: branding.secondaryColor ?? "#64748B" }}
            >
              Secondary
            </span>
            <span
              className="rounded-md px-3 py-1.5 text-sm font-medium text-white"
              style={{ backgroundColor: branding.accentColor ?? "#1E40AF" }}
            >
              Accent
            </span>
            <span className="font-heading text-lg font-bold text-foreground">
              Heading font · {branding.headingFont}
            </span>
            <span className="font-body text-sm text-muted-foreground">
              Body font · {branding.bodyFont}
            </span>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Logo &amp; Favicon</CardTitle>
            <CardDescription>Upload different logos for light and dark mode.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {logoField("Logo — Light mode", branding.logoLightUrl ?? null, (v) =>
              setBranding((p) => ({ ...p, logoLightUrl: v ?? null, logoDarkUrl: v ?? null }))
            )}
            {logoField("Logo — Dark mode", branding.logoDarkUrl ?? null, (v) =>
              setBranding((p) => ({ ...p, logoDarkUrl: v ?? null }))
            )}
            {logoField("Favicon", branding.faviconUrl ?? null, (v) =>
              setBranding((p) => ({ ...p, faviconUrl: v ?? null }))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Brand Colors</CardTitle>
            <CardDescription>Buttons, links, accents and highlights everywhere.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium">Platform name</label>
              <input
                className={inputClass}
                value={branding.platformName ?? ""}
                onChange={(e) => setBranding((p) => ({ ...p, platformName: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Primary</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={branding.primaryColor ?? "#3B82F6"}
                  onChange={(e) => handleColor("primaryColor", e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded-md border border-input bg-background p-1"
                />
                <input
                  type="text"
                  value={branding.primaryColor ?? "#3B82F6"}
                  onChange={(e) => handleColor("primaryColor", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Secondary / Accent</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={branding.secondaryColor ?? "#64748B"}
                  onChange={(e) => handleColor("secondaryColor", e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded-md border border-input bg-background p-1"
                />
                <input
                  type="text"
                  value={branding.secondaryColor ?? "#64748B"}
                  onChange={(e) => handleColor("secondaryColor", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Navy (dark)</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={branding.accentColor ?? "#1E40AF"}
                  onChange={(e) => handleColor("accentColor", e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded-md border border-input bg-background p-1"
                />
                <input
                  type="text"
                  value={branding.accentColor ?? "#1E40AF"}
                  onChange={(e) => handleColor("accentColor", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={reset}>
          <X className="mr-2 h-4 w-4" /> Reset to defaults
        </Button>
        <Button onClick={save} disabled={saving}>
          <Save className="mr-2 h-4 w-4" /> Save branding
        </Button>
      </div>
    </div>
  );
}