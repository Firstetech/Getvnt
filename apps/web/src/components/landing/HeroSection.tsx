"use client";

import Link from "next/link";
import {
  Shield,
  Search,
  Bell,
  ChevronDown,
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
  Sparkles,
  Lock,
  TrendingUp,
  ArrowRight,
  Play,
} from "lucide-react";

const sidebarItems = [
  { label: "Dashboard", icon: LayoutDashboard, active: true },
  { label: "Contacts", icon: Users },
  { label: "Companies", icon: Building2 },
  { label: "Leads", icon: UserPlus },
  { label: "Deals", icon: Briefcase },
  { label: "Pipelines", icon: Kanban },
  { label: "Activities", icon: Activity },
  { label: "Tasks", icon: CheckSquare },
  { label: "Automations", icon: Zap },
  { label: "Analytics", icon: BarChart3 },
  { label: "Integrations", icon: Puzzle },
  { label: "Team", icon: Users },
  { label: "Settings", icon: Settings },
];

const stats = [
  { label: "Total Leads", value: "1,284", change: "+10%" },
  { label: "Qualified Leads", value: "642", change: "+40%" },
  { label: "Open Deals", value: "213", change: "+20%" },
  { label: "Revenue", value: "$125K", change: "+20%" },
];

const funnel = [
  { label: "New", value: "32%", color: "#3b82f6" },
  { label: "Qualified", value: "28%", color: "#8b5cf6" },
  { label: "Proposal", value: "24%", color: "#22c55e" },
  { label: "Won", value: "16%", color: "#f59e0b" },
];

const activity = [
  { text: "New lead from Website", time: "2m ago", tint: "bg-blue-50 text-blue-600", icon: UserPlus },
  { text: "Deal moved to Proposal", time: "5m ago", tint: "bg-amber-50 text-amber-600", icon: Briefcase },
  { text: "Meeting scheduled", time: "10m ago", tint: "bg-rose-50 text-rose-600", icon: Activity },
];

function DashboardMock() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-2xl shadow-slate-900/10">
      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden w-14 flex-shrink-0 flex-col bg-[#121936] px-2.5 py-3 sm:flex">
          <div className="mb-4 flex items-center gap-1.5 px-1.5">
            <span className="flex h-4 w-4 items-center justify-center rounded bg-purple text-white">
              <Shield className="h-2.5 w-2.5" strokeWidth={2.5} />
            </span>
            <span className="text-[10px] font-bold tracking-tight text-white font-heading">
              GET<span className="text-violet-300">VNT</span>
            </span>
          </div>
          <nav className="flex flex-col gap-0.5">
            {sidebarItems.map((item) => (
              <div
                key={item.label}
                className={`flex items-center gap-1.5 rounded px-1.5 py-1.5 text-[9px] font-medium ${
                  item.active ? "bg-purple text-white" : "text-slate-300/70"
                } font-heading`}
              >
                <item.icon className="h-2 w-2" />
                {item.label}
              </div>
            ))}
          </nav>
        </aside>

        {/* Main */}
        <div className="min-w-0 flex-1 bg-[#f8fafc]">
          {/* Topbar */}
          <div className="flex items-center justify-between border-b border-slate-200/50 px-3 py-1.5">
            <div className="flex items-center gap-1.5 rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] text-slate-400 font-sans-body">
              <Search className="h-2 w-2" />
              Search anything...
            </div>
            <div className="flex items-center gap-1.5">
              <Bell className="h-2.5 w-2.5 text-slate-400" />
              <div className="h-4 w-4 rounded-full bg-gradient-to-br from-violet-400 to-indigo-500" />
            </div>
          </div>

          {/* Heading */}
          <div className="flex items-center justify-between px-3 py-1.5">
            <h3 className="text-[11px] font-bold text-slate-900 font-heading">Dashboard</h3>
            <span className="flex items-center gap-0.5 rounded border border-slate-200 bg-white px-1.5 py-0.25 text-[10px] text-slate-500 font-sans-body">
              Last 30d <ChevronDown className="h-1.5 w-1.5" />
            </span>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-2 px-3 pt-2">
            {stats.map((s) => (
              <div key={s.label} className="rounded border border-slate-100 bg-white p-1.5">
                <p className="text-[8px] font-medium text-slate-400">{s.label}</p>
                <p className="text-[11px] font-bold text-slate-900">{s.value}</p>
                <p className="text-[8px] font-semibold text-green-600">+{s.change}</p>
              </div>
            ))}
          </div>

          {/* Panels */}
          <div className="grid grid-cols-[1fr_1fr] gap-2 px-3 py-2">
            {/* Funnel */}
            <div className="rounded border border-slate-100 bg-white p-2">
              <p className="mb-1 text-[9px] font-semibold text-slate-700 font-heading">Sales Pipeline</p>
              <div className="flex items-center gap-1.5">
                <svg viewBox="0 0 112 96" className="h-[56px] w-[64px] flex-shrink-0">
                  <polygon points="2,2 110,2 95,25 17,25" fill="#3b82f6" />
                  <polygon points="19,29 93,29 80,52 32,52" fill="#8b5cf6" />
                  <polygon points="34,55 78,55 67,76 45,76" fill="#22c55e" />
                  <polygon points="47,79 65,79 60,93 52,93" fill="#f59e0b" />
                </svg>
                <ul className="space-y-0.5">
                  {funnel.map((f) => (
                    <li key={f.label} className="flex items-center gap-1 text-[8px] text-slate-500 font-sans-body">
                      <span className="h-1 w-1 rounded-full" style={{ backgroundColor: f.color }} />
                      <span className="text-slate-700 font-sans-body">{f.label}</span>
                      <span className="ml-auto font-semibold text-slate-900 font-heading">{f.value}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Activity */}
            <div className="rounded border border-slate-100 bg-white p-2">
              <p className="mb-1 text-[9px] font-semibold text-slate-700 font-heading">Recent Activity</p>
              <ul className="space-y-0.75">
                {activity.map((a) => (
                  <li key={a.text} className="flex items-center gap-1">
                    <span className={`flex h-3.5 w-3.5 flex-shrink-0 items-center justify-center rounded ${a.tint}`}>
                      <a.icon className="h-2 w-2" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[8px] font-medium text-slate-700 font-sans-body">{a.text}</p>
                      <p className="text-[8px] text-slate-400 font-sans-body">{a.time}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HeroSection() {
  return (
    <section className="relative isolate min-h-screen overflow-hidden bg-gradient-to-b from-[#fcf8ff] via-[#f5f1ff] to-[#fdfdff] pb-16 pt-24 lg:pb-20 lg:pt-28">
      {/* Decorative glows matching screenshot */}
      <div className="pointer-events-none absolute -right-20 top-40 h-[600px] w-[600px] rounded-full bg-violet-200/40 blur-[128px]" />
      <div className="pointer-events-none absolute -right-32 top-16 h-[400px] w-[400px] rounded-full bg-purple-200/30 blur-[96px]" />
      <div className="pointer-events-none absolute -left-20 -top-40 h-[500px] w-[500px] rounded-full bg-violet-100/30 blur-[128px]" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-16 lg:grid-cols-[48%_52%] lg:gap-16">
          {/* Left */}
          <div className="text-center lg:text-left">
            <div className="mb-6 inline-flex items-center gap-1.5 rounded-full bg-purple/10 px-3 py-1 text-xs font-semibold text-purple shadow-sm font-heading">
              <Sparkles className="h-3 w-3" />
              <span>AI-Powered CRM</span>
            </div>

            <h1 className="mx-auto mb-6 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-[3rem] lg:text-left lg:mx-0 font-heading">
              Capture. Manage.
              <br />
              Convert.
              <span className="block text-purple">Every Customer Relationship.</span>
            </h1>

            <p className="mb-8 max-w-xl text-lg leading-relaxed text-slate-600 lg:text-[1.125rem] font-sans-body">
              Bring your leads, contacts, deals and sales automation together in one intelligent CRM platform.
            </p>

            <div className="mb-8 flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:gap-4 lg:justify-start">
              <Link
                href="/auth/register"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-purple px-7 py-3 text-base font-semibold text-purple-foreground shadow-lg shadow-purple-25 transition-all hover:-translate-y-0.5 hover:bg-purple/90 hover:shadow-xl font-heading"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="#features"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-7 py-3 text-base font-semibold text-slate-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50 font-heading"
              >
                <Play className="h-4 w-4" />
                Explore the Platform
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 lg:justify-start font-sans-body">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
                <Shield className="h-4 w-4 text-slate-600" />
                <span>Secure &amp; Reliable</span>
              </div>
              <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
                <Zap className="h-4 w-4 text-slate-600" />
                <span>Easy to Use</span>
              </div>
              <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
                <TrendingUp className="h-4 w-4 text-slate-600" />
                <span>Built for Growth</span>
              </div>
            </div>
          </div>

          {/* Right - dashboard */}
          <div className="relative">
            <div className="relative isolate">
              <DashboardMock />
            </div>
            {/* floating lock card */}
            <div className="absolute bottom-[-2rem] left-[-3rem] hidden items-center gap-2 rounded-full border border-slate-100 bg-white px-3 py-1.5 shadow-2xl shadow-slate-900/10 sm:flex">
              <span className="flex h-5 w-5 items-center justify-center rounded-lg bg-teal text-white">
                <Lock className="h-2.5 w-2.5" />
              </span>
              <div className="text-left">
                <p className="text-xs font-bold text-slate-900 font-heading">Bank-level</p>
                <p className="text-[10px] text-slate-500 font-sans-body">security</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
