"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { useBrand } from "@/lib/brand/BrandContext";
import { BrandLogo } from "@/lib/brand/BrandLogo";
import {
  bodyFontOptions,
  defaultBrandSettings,
  headingFontOptions,
  type BrandSettings,
} from "@/lib/brand/types";
import { api } from "@/lib/api-client";

interface PlatformBrandingRow {
  platformName?: string;
  logoLightUrl?: string | null;
  logoDarkUrl?: string | null;
  faviconUrl?: string | null;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  headingFont?: string;
  bodyFont?: string;
}

function brandFromRow(row: PlatformBrandingRow): Partial<BrandSettings> {
  return {
    ...(row.logoLightUrl ? { logoLight: row.logoLightUrl, logoBlack: row.logoLightUrl } : {}),
    ...(row.logoDarkUrl ? { logoDark: row.logoDarkUrl, logoWhite: row.logoDarkUrl } : {}),
    ...(row.faviconUrl ? { favicon: row.faviconUrl } : {}),
    ...(row.primaryColor ? { colorPrimary: row.primaryColor } : {}),
    ...(row.secondaryColor ? { colorSecondary: row.secondaryColor } : {}),
    ...(row.accentColor ? { colorNavy: row.accentColor } : {}),
    ...(row.headingFont ? { fontHeading: row.headingFont } : {}),
    ...(row.bodyFont ? { fontBody: row.bodyFont } : {}),
  };
}

function rowFromBrand(settings: BrandSettings): PlatformBrandingRow {
  return {
    logoLightUrl: settings.logoLight,
    logoDarkUrl: settings.logoDark,
    faviconUrl: settings.favicon,
    primaryColor: settings.colorPrimary,
    secondaryColor: settings.colorSecondary,
    accentColor: settings.colorNavy,
    headingFont: settings.fontHeading,
    bodyFont: settings.fontBody,
  };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function LogoField({
  label,
  value,
  onChange,
  previewClassName = "bg-white",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  previewClassName?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    onChange(dataUrl);
    e.target.value = "";
  };

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">{label}</label>
      <div
        className={`flex h-24 items-center justify-center rounded-lg border border-input p-3 ${previewClassName}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={value}
          alt={`${label} preview`}
          className="max-h-full w-auto max-w-full object-contain"
        />
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Upload
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/svg+xml,image/webp,image/x-icon"
          className="hidden"
          onChange={handleFile}
        />
        <input
          type="text"
          value={value.startsWith("data:") ? "" : value}
          placeholder="or paste image URL"
          onChange={(e) => onChange(e.target.value)}
          className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>
    </div>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-12 cursor-pointer rounded-md border border-input bg-background p-1"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-md border border-input bg-background px-3 py-1.5 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>
    </div>
  );
}

function FontField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      >
        {options.map((font) => (
          <option key={font} value={font} style={{ fontFamily: font }}>
            {font}
          </option>
        ))}
      </select>
    </div>
  );
}

/**
 * Branding editor. By default it edits the per-browser brand settings used by
 * the tenant app. Pass `remote` on platform-owner pages to load and persist the
 * same settings in the database via `/api/saas-owner/branding`.
 */
export const BrandingSettings = ({ remote = false }: { remote?: boolean }) => {
  const { settings, updateSettings, resetSettings, setSettings } = useBrand();
  const [status, setStatus] = useState<string | null>(null);
  const hydrated = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!remote) return;
    let active = true;
    api<{ settings: PlatformBrandingRow }>("/api/saas-owner/branding")
      .then((data) => {
        if (!active) return;
        setSettings({ ...defaultBrandSettings, ...brandFromRow(data.settings) });
        hydrated.current = true;
      })
      .catch((err) => {
        if (active) setStatus(err instanceof Error ? err.message : "Unable to load platform branding");
      });
    return () => {
      active = false;
    };
  }, [remote, setSettings]);

  const persist = useCallback(
    (next: BrandSettings) => {
      if (!remote || !hydrated.current) return;
      setStatus("Saving…");
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        api("/api/saas-owner/branding", {
          method: "PATCH",
          body: JSON.stringify(rowFromBrand(next)),
        })
          .then(() => setStatus("Saved to platform settings"))
          .catch((err) => setStatus(err instanceof Error ? err.message : "Save failed"));
      }, 500);
    },
    [remote],
  );

  useEffect(() => {
    if (remote && hydrated.current) persist(settings);
  }, [settings, remote, persist]);

  return (
    <div className="space-y-6">
      {remote && status && <p className="text-sm text-muted-foreground">{status}</p>}
      {/* Live preview */}
      <Card>
        <CardHeader>
          <CardTitle>Live Preview</CardTitle>
          <CardDescription>
            Changes apply instantly across the whole platform.
          </CardDescription>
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
            <span className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground">
              Primary
            </span>
            <span
              className="rounded-md px-3 py-1.5 text-sm font-medium text-white"
              style={{ backgroundColor: "var(--brand-secondary)" }}
            >
              Secondary
            </span>
            <span
              className="rounded-md px-3 py-1.5 text-sm font-medium text-white"
              style={{ backgroundColor: "var(--brand-navy)" }}
            >
              Navy
            </span>
            <span className="font-heading text-lg font-bold text-foreground">
              Heading font · {settings.fontHeading}
            </span>
            <span className="font-sans-body text-sm text-muted-foreground">
              Body font · {settings.fontBody}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Logos & favicon */}
      <Card>
        <CardHeader>
          <CardTitle>Logo &amp; Favicon</CardTitle>
          <CardDescription>
            Upload different logos for light and dark mode, plus a favicon.
            PNG, JPG, SVG or WEBP.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-2">
            <LogoField
              label="Logo — Light mode"
              value={settings.logoLight}
              previewClassName="bg-white"
              onChange={(v) => updateSettings({ logoLight: v })}
            />
            <LogoField
              label="Logo — Dark mode"
              value={settings.logoDark}
              previewClassName="bg-slate-900"
              onChange={(v) => updateSettings({ logoDark: v, logoWhite: v })}
            />
            <LogoField
              label="Favicon"
              value={settings.favicon}
              previewClassName="bg-white"
              onChange={(v) => updateSettings({ favicon: v })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Colors */}
      <Card>
        <CardHeader>
          <CardTitle>Brand Colors</CardTitle>
          <CardDescription>
            These colors drive buttons, links, accents and highlights everywhere.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 sm:grid-cols-3">
            <ColorField
              label="Primary"
              value={settings.colorPrimary}
              onChange={(v) => updateSettings({ colorPrimary: v })}
            />
            <ColorField
              label="Secondary / Accent"
              value={settings.colorSecondary}
              onChange={(v) => updateSettings({ colorSecondary: v })}
            />
            <ColorField
              label="Navy (dark)"
              value={settings.colorNavy}
              onChange={(v) => updateSettings({ colorNavy: v })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Typography */}
      <Card>
        <CardHeader>
          <CardTitle>Typography</CardTitle>
          <CardDescription>
            Choose the heading and body fonts used across the platform.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 sm:grid-cols-2">
            <FontField
              label="Heading font"
              value={settings.fontHeading}
              options={headingFontOptions}
              onChange={(v) => updateSettings({ fontHeading: v })}
            />
            <FontField
              label="Body font"
              value={settings.fontBody}
              options={bodyFontOptions}
              onChange={(v) => updateSettings({ fontBody: v })}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={resetSettings}
          className="rounded-md border border-input px-4 py-2 text-sm font-medium text-foreground hover:bg-accent"
        >
          Reset to defaults
        </button>
      </div>
    </div>
  );
};
