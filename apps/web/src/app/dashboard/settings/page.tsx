"use client";
export const dynamic = 'force-dynamic';
import Link from "next/link";
import { useState, useEffect } from "react";
import { BrandingSettings } from "@/components/BrandingSettings";
import { api } from "@/lib/api-client";

interface TenantInfo {
  id: string;
  name: string;
  timezone: string;
  currency: string;
  domain: string | null;
  plan?: { name: string } | null;
  _count?: { users: number; leads: number; contacts: number; automations: number };
}

interface AccountSetting {
  id: string;
  label: string;
  description: string;
}

interface UserInfo {
  role: string;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<AccountSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api<{ tenant: TenantInfo }>("/api/settings"),
      api<{ user: UserInfo }>("/api/auth/me"),
    ])
      .then(([tenantData, userData]) => {
        const t = tenantData.tenant;
        const counts = t._count;
        setSettings([
          { id: "name", label: "Workspace", description: t.name },
          { id: "plan", label: "Plan", description: t.plan?.name ?? "No plan assigned" },
          { id: "timezone", label: "Timezone", description: t.timezone },
          { id: "currency", label: "Currency", description: t.currency },
          {
            id: "usage",
            label: "Usage",
            description: counts
              ? `${counts.users} users · ${counts.leads} leads · ${counts.contacts} contacts · ${counts.automations} automations`
              : "—",
          },
        ]);
        setUserRole(userData.user?.role ?? null);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Only owner and admin can manage branding (they have write/manage access to settings)
  const canManageBranding = userRole === "owner" || userRole === "admin";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.05] max-w-3xl">
            Control Your{" "}
            <span className="bg-brand-gradient bg-clip-text text-transparent">
              Platform.
            </span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mt-4">
            Configure your account and tenant settings
          </p>
        </div>
      </div>

      <div className="grid gap-6">
        {/* Workspace Branding - Only for workspace owners and admins */}
        {canManageBranding && (
          <div className="space-y-3">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Workspace Branding</h2>
              <p className="text-sm text-muted-foreground">
                Customize the logo, favicon, colors and fonts for your workspace.
              </p>
            </div>
            <BrandingSettings />
          </div>
        )}

        {/* Account Settings */}
        <div className="border border-input bg-card rounded-3xl shadow-sm">
          <div className="p-6 border-b border-input">
            <h2 className="text-lg font-semibold text-foreground">Account Settings</h2>
          </div>
          <div className="p-6 space-y-4">
            {loading ? (
              <div className="text-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto" />
              </div>
            ) : (
              settings.map((setting) => (
                <div key={setting.id} className="space-y-2">
                  <h3 className="font-medium text-foreground">{setting.label}</h3>
                  {setting.description && (
                    <p className="text-sm text-muted-foreground">{setting.description}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Team Settings */}
        <div className="border border-input bg-card rounded-3xl shadow-sm">
          <div className="p-6 border-b border-input">
            <h2 className="text-lg font-semibold text-foreground">Team Settings</h2>
          </div>
          <div className="p-6">
            <div className="grid gap-4 md:grid-cols-2">
              <Link href="/dashboard/settings/roles" className="flex items-center justify-between p-4 border border-input rounded-lg hover:bg-accent/30 transition-colors">
                <div>
                  <h3 className="font-semibold text-foreground">Roles & Permissions</h3>
                  <p className="text-sm text-muted-foreground">
                    Define roles and what they can access
                  </p>
                </div>
              </Link>
              <Link href="/dashboard/settings/users" className="flex items-center justify-between p-4 border border-input rounded-lg hover:bg-accent/30 transition-colors">
                <div>
                  <h3 className="font-semibold text-foreground">Team Members</h3>
                  <p className="text-sm text-muted-foreground">
                    Manage users and their access
                  </p>
                </div>
              </Link>
            </div>
          </div>
        </div>

        {/* Billing */}
        <div className="border border-input bg-card rounded-3xl shadow-sm">
          <div className="p-6 border-b border-input">
            <h2 className="text-lg font-semibold text-foreground">Billing</h2>
          </div>
          <div className="p-6">
            <div className="grid gap-4 md:grid-cols-2">
              <Link href="/dashboard/settings/billing" className="flex items-center justify-between p-4 border border-input rounded-lg hover:bg-accent/30 transition-colors">
                <div>
                  <h3 className="font-semibold text-foreground">Subscription</h3>
                  <p className="text-sm text-muted-foreground">
                    View current plan and usage
                  </p>
                </div>
              </Link>
              <Link href="/dashboard/settings/invoices" className="flex items-center justify-between p-4 border border-input rounded-lg hover:bg-accent/30 transition-colors">
                <div>
                  <h3 className="font-semibold text-foreground">Invoices</h3>
                  <p className="text-sm text-muted-foreground">
                    View and download past invoices
                  </p>
                </div>
              </Link>
            </div>
          </div>
        </div>

        {/* Integrations */}
        <div className="border border-input bg-card rounded-3xl shadow-sm">
          <div className="p-6 border-b border-input">
            <h2 className="text-lg font-semibold text-foreground">Integrations</h2>
          </div>
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-foreground">Website Widget</h3>
                <p className="text-sm text-muted-foreground">Embed a chat widget on your website</p>
              </div>
              <button
                onClick={() => alert("Integration configuration would appear here.")}
                className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent/50 px-6 py-2.5"
              >
                Configure
              </button>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-foreground">Zapier</h3>
                <p className="text-sm text-muted-foreground">Connect with 5,000+ apps</p>
              </div>
              <button
                onClick={() => alert("Zapier integration configuration would appear here.")}
                className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent/50 px-6 py-2.5"
              >
                Connect
              </button>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-foreground">Email (SMTP)</h3>
                <p className="text-sm text-muted-foreground">Send emails directly through your SMTP server</p>
              </div>
              <Link href="/dashboard/settings/integrations" className="inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent/50 px-6 py-2.5">
                Configure
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}