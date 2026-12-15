"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { href: "/saas-owner/control-centre", label: "Overview" },
  { href: "/saas-owner/tenants", label: "Tenants" },
  { href: "/saas-owner/users", label: "Users" },
  { href: "/saas-owner/owners", label: "Owners" },
  { href: "/saas-owner/plans", label: "Plans" },
  { href: "/saas-owner/billing", label: "Billing" },
  { href: "/saas-owner/branding", label: "Branding" },
  { href: "/saas-owner/crm-config", label: "CRM config" },
  { href: "/saas-owner/ai", label: "AI" },
  { href: "/saas-owner/automations", label: "Automations" },
  { href: "/saas-owner/integrations", label: "Integrations" },
  { href: "/saas-owner/email", label: "Email" },
  { href: "/saas-owner/security", label: "Security" },
  { href: "/saas-owner/config", label: "Configuration" },
  { href: "/saas-owner/api", label: "API & webhooks" },
  { href: "/saas-owner/announcements", label: "Announcements" },
  { href: "/saas-owner/support", label: "Support" },
  { href: "/saas-owner/analytics", label: "Analytics" },
  { href: "/saas-owner/health", label: "Health" },
  { href: "/saas-owner/backups", label: "Backups" },
  { href: "/saas-owner/deployments", label: "Deployments" },
  { href: "/saas-owner/settings", label: "Settings" },
  { href: "/saas-owner/audit", label: "Audit log" },
];

export function OwnerNav() {
  const pathname = usePathname();
  return (
    <nav className="border-b border-input bg-background/95">
      <div className="flex gap-1 overflow-x-auto px-6 py-2">
        {SECTIONS.map((section) => {
          const active = pathname === section.href || pathname.startsWith(`${section.href}/`);
          return (
            <Link
              key={section.href}
              href={section.href}
              className={cn(
                "whitespace-nowrap rounded-md px-3 py-1.5 text-sm transition-colors",
                active
                  ? "bg-primary/10 font-medium text-primary"
                  : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
              )}
            >
              {section.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
