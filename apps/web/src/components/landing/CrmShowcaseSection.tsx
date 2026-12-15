"use client";

import Link from "next/link";
import {
  Shield,
  Search,
  Plus,
  Sparkles,
  Check,
  LayoutDashboard,
  Users,
  Building2,
  UserPlus,
  Briefcase,
  Kanban,
  Activity,
  CheckSquare,
  Zap,
  BarChart3,
  Puzzle,
  Settings,
  ChevronDown,
} from "lucide-react";

const sidebarItems = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Contacts", icon: Users },
  { label: "Companies", icon: Building2 },
  { label: "Leads", icon: UserPlus },
  { label: "Deals", icon: Briefcase, active: true },
  { label: "Pipelines", icon: Kanban },
  { label: "Activities", icon: Activity },
  { label: "Tasks", icon: CheckSquare },
  { label: "Automations", icon: Zap },
  { label: "Analytics", icon: BarChart3 },
  { label: "Integrations", icon: Puzzle },
  { label: "Settings", icon: Settings },
];

const columns = [
  {
    title: "New",
    count: 32,
    dot: "bg-emerald-500",
    deals: [
      { company: "Acme Corp", value: "$35K", initials: "AC", tone: "bg-violet-500" },
      { company: "Tech Solutions", value: "$18K", initials: "TS", tone: "bg-sky-500" },
      { company: "Global Media", value: "$32K", initials: "GM", tone: "bg-amber-500" },
    ],
  },
  {
    title: "Qualified",
    count: 28,
    dot: "bg-amber-500",
    deals: [
      { company: "Innovate Lab", value: "$46K", initials: "IL", tone: "bg-emerald-500" },
      { company: "NextGen", value: "$28K", initials: "NG", tone: "bg-indigo-500" },
      { company: "FutureTech", value: "$52K", initials: "FT", tone: "bg-rose-500" },
    ],
  },
  {
    title: "Proposal",
    count: 24,
    dot: "bg-violet-500",
    deals: [
      { company: "Digital Dynamics", value: "$73K", initials: "DD", tone: "bg-fuchsia-500" },
      { company: "Creative Agency", value: "$40K", initials: "CA", tone: "bg-teal-500" },
      { company: "Smart Solutions", value: "$60K", initials: "SS", tone: "bg-orange-500" },
    ],
  },
];

const benefits = ["Powerful CRM dashboard", "AI-driven insights", "Automated workflows", "Real-time reporting", "Customizable pipelines", "Integration hub", "Team collaboration"];

export function CrmShowcaseSection() {
  return (
    <section className="bg-[#f6f4ff] py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-slate-200/70 bg-gradient-to-br from-[#efe9ff] via-[#f3eeff] to-[#f7f3ff] p-5 shadow-sm">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-violet-300/30 blur-2xl" />
          
          <div className="relative grid items-center gap-8 lg:grid-cols-[38%_62%] lg:gap-10">
            {/* Left */}
            <div className="flex flex-col gap-6">
              <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 text-sm font-semibold text-purple ring-1 ring-purple/10 font-heading">
                <Sparkles className="h-3.5 w-3.5" />
                A Smarter CRM Experience
              </span>
              
              <h2 className="mb-4 text-2xl font-bold leading-tight text-purple sm:text-3xl lg:text-[2rem] font-heading">
                Turn Relationships
                <br />
                Into Revenue
              </h2>
              
              <p className="mb-6 max-w-md text-lg text-slate-600 font-sans-body">
                Get a complete view of your customers and close more deals with AI-powered insights and automation.
              </p>
              
              <ul className="mb-6 space-y-3">
                {benefits.map((benefit) => (
                  <li key={benefit} className="flex items-center gap-2.5 text-base font-medium text-slate-700 font-heading">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-purple text-white">
                      <Check className="h-3 w-3 strokeWidth-3" />
                    </span>
                    {benefit}
                  </li>
                ))}
              </ul>
              
              <Link
                href="/auth/register"
                className="inline-flex items-center gap-2 rounded-full bg-purple px-6 py-2.5 text-base font-semibold text-white shadow-md shadow-purple/20 transition-all hover:bg-purple/90"
              >
                <Sparkles className="h-3 w-3" />
                Explore CRM
              </Link>
            </div>
            
            {/* Right - Kanban */}
            <div className="relative">
              <div className="overflow-hidden rounded-xl border border-slate-200/70 bg-white shadow-xl shadow-slate-900/10">
                <div className="flex">
                  {/* Sidebar */}
                  <aside className="hidden w-14 flex-shrink-0 flex-col bg-[#121936] px-2.5 py-2.5 sm:flex">
                    <div className="mb-3 flex items-center gap-1.5 px-1.5">
                      <span className="flex h-4 w-4 items-center justify-center rounded bg-purple text-white">
                        <Shield className="h-2.5 w-2.5" strokeWidth={2} />
                      </span>
                      <span className="text-[10px] font-bold tracking-tight text-white font-heading">
                        GET<span className="text-violet-300">VNT</span>
                      </span>
                    </div>
                    <nav className="flex flex-col gap-0.5">
                      {sidebarItems.map((item) => (
                        <div
                          key={item.label}
                          className={`flex items-center gap-1.5 rounded px-1.5 py-1 text-[8px] font-medium ${
                            item.active ? "bg-purple text-white" : "text-slate-300/70"
                          } font-heading`}
                        >
                          <item.icon className="h-2 w-2" />
                          {item.label}
                        </div>
                      ))}
                    </nav>
                  </aside>
                  
                  {/* Kanban */}
                  <div className="min-w-0 flex-1 bg-[#f8fafc]">
                    <div className="flex items-center justify-between border-b border-slate-200/50 px-2.5 py-1.5">
                      <h3 className="text-[12px] font-bold text-slate-900 font-heading">Deals</h3>
                      <div className="hidden items-center gap-0.5 rounded border border-slate-200 bg-white px-1 py-0.25 md:flex font-sans-body">
                        <Search className="h-2 w-2" /> Search...
                      </div>
                      <span className="inline-flex items-center gap-0.5 rounded bg-purple px-1.5 py-0.25 text-[8px] font-semibold text-white font-heading">
                        <Plus className="h-2 w-2" /> New Deal
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-2 p-2">
                      {columns.map((col) => (
                        <div key={col.title} className="rounded-lg bg-slate-100/60 p-2">
                          <div className="mb-1.5 flex items-center justify-between px-0.5">
                            <span className="flex items-center gap-0.5 text-[9px] font-semibold text-slate-700 font-heading">
                              <span className={`h-1 w-1 rounded-full ${col.dot}`} />
                              {col.title}
                              <span className="text-slate-400 font-sans-body">({col.count}%)</span>
                            </span>
                            <ChevronDown className="h-2 w-2 text-slate-400" />
                          </div>
                          <div className="space-y-1.5">
                            {col.deals.map((deal) => (
                              <div
                                key={deal.company}
                                className="rounded border border-slate-100 bg-white p-1.5 shadow-sm"
                              >
                                <p className="text-[9px] font-semibold leading-tight text-slate-800 font-heading">
                                  {deal.company}
                                </p>
                                <p className="mt-0.5 text-[8px] font-bold text-teal">{deal.value}</p>
                                <div className="mt-1 flex items-center justify-between">
                                  <div className="h-0.5 w-6 rounded-full bg-slate-100">
                                    <div className="h-0.5 w-3 rounded-full bg-purple/50" />
                                  </div>
                                  <span
                                    className={`flex h-3.5 w-3.5 items-center justify-center rounded-full text-[7px] font-bold text-white ${deal.tone}`}
                                  >
                                    {deal.initials}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}