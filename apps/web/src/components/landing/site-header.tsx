"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Menu, ArrowRight, Shield } from "lucide-react";

type NavItem = { label: string; href: string };
type NavGroup = { label: string; href: string; items: NavItem[] };

const navGroups: NavGroup[] = [
  {
    label: "Features",
    href: "/features",
    items: [
      { label: "Contact Management", href: "/features" },
      { label: "Lead Qualification", href: "/features" },
      { label: "Sales Pipeline", href: "/crm" },
      { label: "Automation", href: "/features" },
    ],
  },
  {
    label: "CRM",
    href: "/crm",
    items: [
      { label: "Pipeline", href: "/crm" },
      { label: "Deals", href: "/crm" },
      { label: "Automations", href: "/integrations" },
      { label: "Activities", href: "/crm" },
    ],
  },
  {
    label: "Integrations",
    href: "/integrations",
    items: [
      { label: "Slack", href: "/integrations" },
      { label: "Gmail", href: "/integrations" },
      { label: "Zapier", href: "/integrations" },
      { label: "Webhooks", href: "/integrations" },
    ],
  },
  { label: "Pricing", href: "/pricing", items: [] },
  {
    label: "Resources",
    href: "/resources",
    items: [
      { label: "Blog", href: "/blog" },
      { label: "Guides", href: "/guides" },
      { label: "Help Center", href: "/help-center" },
      { label: "FAQ", href: "/resources" },
    ],
  },
];

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="fixed top-0 inset-x-0 z-50 h-19 border-b border-slate-100 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-5 sm:px-8">
        {/* Logo */}
        <Link href="/landing" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple text-purple-foreground shadow-sm shadow-purple-30">
            <Shield className="h-5 w-5" strokeWidth={2.5} />
          </span>
          <span className="text-xl font-extrabold tracking-tight text-slate-900 font-heading">
            GET<span className="text-purple">VNT</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden lg:flex items-center gap-7">
          {navGroups.map((group) => (
            <div key={group.label} className="group relative">
              <button className="flex items-center gap-1 text-[15px] font-medium text-slate-700 transition-colors hover:text-purple font-heading">
                {group.label}
                {group.items.length > 0 && (
                  <ChevronDown className="h-4 w-4 text-slate-400 transition-transform group-hover:rotate-180" />
                )}
              </button>
              {group.items.length > 0 && (
                <div className="invisible absolute left-0 top-full mt-3 w-56 translate-y-1 rounded-2xl border border-slate-100 bg-white p-2 opacity-0 shadow-xl shadow-slate-900/5 transition-all duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                  {group.items.map((item) => (
                    <Link
                      key={item.label}
                      href={item.href}
                      className="block rounded-xl px-3 py-2 text-sm text-slate-600 transition-colors hover:bg-purple/5 hover:text-purple font-heading"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        {/* Right actions */}
        <div className="hidden lg:flex items-center gap-6">
          <Link
            href="/auth/signin"
            className="text-[15px] font-semibold text-slate-900 transition-colors hover:text-purple font-heading"
          >
            Sign In
          </Link>
          <Link
            href="/auth/register"
            className="inline-flex items-center gap-1.5 rounded-full bg-purple px-5 py-2.5 text-sm font-semibold text-purple-foreground shadow-sm shadow-purple/30 transition-all hover:bg-purple/90 hover:shadow-md font-heading"
          >
            Get Started
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Mobile toggle */}
        <button
          className="flex lg:hidden items-center justify-center rounded-lg p-2 text-slate-800 transition-colors hover:bg-purple/5"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          <Menu className="h-6 w-6" />
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-100 bg-white px-5 pb-6 pt-2 shadow-lg">
          <nav className="flex flex-col">
            {navGroups.map((group) => (
              <Link
                key={group.label}
                href={group.href}
                onClick={() => setMobileOpen(false)}
                className="border-b border-slate-100 py-3 text-sm font-medium text-slate-700 hover:text-purple font-heading"
              >
                {group.label}
              </Link>
            ))}
            <Link
              href="/auth/signin"
              onClick={() => setMobileOpen(false)}
              className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 font-heading"
            >
              Sign In
            </Link>
            <Link
              href="/auth/register"
              onClick={() => setMobileOpen(false)}
              className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-full bg-purple px-5 py-3 text-sm font-semibold text-purple-foreground font-heading"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
