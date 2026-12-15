"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Home,
  Users,
  Shield,
  Database,
  BarChart3,
  Settings,
  MessageCircle,
  Calendar,
  Menu,
  Bell,
  ChevronDown,
  Workflow,
  TrendingUp,
  UserCheck,
  PlusCircle,
  LogOut,
  X,
  Compass,
  Plug,
  Target,
  FileText,
  Layers,
} from "lucide-react";

import { BrandLogo } from "@/lib/brand/BrandLogo";

type NavItem = { name: string; href: string; icon: React.ElementType };

const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Workspace",
    items: [
      { name: "Overview", href: "/dashboard/overview", icon: Home },
      { name: "Messages", href: "/dashboard/conversations", icon: MessageCircle },
      { name: "Calendar", href: "/dashboard/activities", icon: Calendar },
      { name: "Contacts", href: "/dashboard/contacts", icon: Users },
      { name: "Companies", href: "/dashboard/companies", icon: Database },
    ],
  },
  {
    label: "Sales",
    items: [
      { name: "Leads", href: "/dashboard/leads", icon: Shield },
      { name: "Lead Discovery", href: "/dashboard/campaigns", icon: Compass },
      { name: "Deals", href: "/dashboard/deals", icon: TrendingUp },
      { name: "Pipeline", href: "/dashboard/pipeline", icon: Layers },
      { name: "AI Qualification", href: "/dashboard/ai-qualification", icon: UserCheck },
    ],
  },
  {
    label: "Automation",
    items: [
      { name: "Automation", href: "/dashboard/automations", icon: Workflow },
      { name: "Goals", href: "/dashboard/goals", icon: Target },
      { name: "Content", href: "/dashboard/contents", icon: FileText },
      { name: "Integrations", href: "/dashboard/integrations", icon: Plug },
    ],
  },
  {
    label: "Account",
    items: [
      { name: "Team", href: "/dashboard/team", icon: Users },
      { name: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
      { name: "Settings", href: "/dashboard/settings", icon: Settings },
    ],
  },
];

export function DashboardShell({
  displayName,
  children,
}: {
  displayName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setMenuOpen(false);
      }
    }
    function onClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-input px-6">
        <Link href="/dashboard/overview" className="flex items-center gap-3">
          <BrandLogo variant="default" size="md" />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {navGroups.map((group) => (
          <div key={group.label} className="mb-5">
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={
                      active
                        ? "flex items-center gap-3 rounded-lg bg-primary/10 px-3 py-2 text-sm font-medium text-primary"
                        : "flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                    }
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-input p-3">
        <Link
          href="/dashboard/contacts/new"
          className="flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <PlusCircle className="h-4 w-4" />
          Add contact
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute inset-y-0 left-0 w-72 border-r border-input bg-card shadow-xl">
            {sidebar}
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-input bg-card/50 lg:flex">
        {sidebar}
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur-sm lg:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
            aria-label="Open navigation"
            aria-expanded={mobileOpen}
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">Dashboard</p>
            <p className="truncate text-xs text-muted-foreground">
              Welcome back, {displayName}
            </p>
          </div>

          <Link
            href="/dashboard/activities"
            className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="View recent activity"
          >
            <Bell className="h-5 w-5" />
          </Link>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-accent"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                {displayName.slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden max-w-[10rem] truncate md:inline">{displayName}</span>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-48 overflow-hidden rounded-lg border border-input bg-card shadow-lg"
              >
                <Link
                  href="/dashboard/settings"
                  role="menuitem"
                  className="block px-3 py-2 text-sm text-foreground hover:bg-accent"
                >
                  Profile and settings
                </Link>
                <Link
                  href="/dashboard/settings/billing"
                  role="menuitem"
                  className="block px-3 py-2 text-sm text-foreground hover:bg-accent"
                >
                  Billing
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  onClick={async () => {
                    try {
                      await fetch("/api/auth/logout", { method: "POST" });
                    } finally {
                      window.location.href = "/auth/login";
                    }
                  }}
                  className="flex w-full items-center gap-2 border-t border-input px-3 py-2 text-left text-sm text-destructive hover:bg-accent"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
