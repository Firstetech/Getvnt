import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Home,
  Users,
  Shield,
  Database,
  BarChart3,
  Settings,
  MessageCircle,
  Calendar,
  Search,
  Menu,
  Bell,
  ChevronDown,
  Workflow,
  TrendingUp,
  UserCheck,
  FileText,
  PlusCircle,
  LogOut,
} from "lucide-react";

import { BrandLogo } from "@/lib/brand/BrandLogo";
import { getAuthUser } from "@/lib/auth";
import { LogoutButton } from "@/components/LogoutButton";

// Force dynamic rendering for the entire dashboard
export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
}

const mainNav: NavItem[] = [
  { name: "Overview", href: "/dashboard/overview", icon: Home },
  { name: "Messages", href: "/dashboard/conversations", icon: MessageCircle },
  { name: "Calendar", href: "/dashboard/activities", icon: Calendar },
  { name: "Contacts", href: "/dashboard/contacts", icon: Users },
  { name: "Companies", href: "/dashboard/companies", icon: Database },
  { name: "Leads", href: "/dashboard/leads", icon: Shield },
  { name: "Deals", href: "/dashboard/deals", icon: TrendingUp },
  { name: "Pipeline", href: "/dashboard/pipeline", icon: BarChart3 },
  { name: "AI Qualification", href: "/dashboard/ai-qualification", icon: UserCheck },
  { name: "Automation", href: "/dashboard/automations", icon: Workflow },
  { name: "Team", href: "/dashboard/team", icon: UserCheck },
  { name: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
  { name: "Settings", href: "/dashboard/settings", icon: Settings },
];

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getAuthUser();
  if (!user) redirect("/auth/login");
  const displayName = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Mobile sidebar toggle */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button className="rounded-md p-2 hover:bg-accent transition-colors">
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:flex-col border-r border-input bg-card/50">
        {/* Logo/Header */}
        <div className="flex h-16 items-center px-6 border-b border-input">
          <Link href="/dashboard/overview" className="flex items-center gap-3">
            <BrandLogo variant="default" size="md" />
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 flex flex-col pt-4">
          <div className="space-y-1 px-3">
            {mainNav.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm text-muted-foreground hover:text-foreground"
              >
                <item.icon className="h-5 w-5 flex-shrink-0" />
                <span>{item.name}</span>
              </Link>
            ))}
          </div>

          {/* Quick Actions */}
          <div className="mt-auto px-3 pb-4">
            <Link href="/dashboard/contacts/new" className="flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-primary hover:text-primary-foreground bg-primary/10 hover:bg-primary transition-colors">
              <PlusCircle className="h-4 w-4" />
              Add Contact
            </Link>
          </div>
        </nav>
      </aside>

      {/* Main content area */}
      <div className="lg:pl-[16rem]">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-background/95 px-4 py-3 backdrop-blur-sm lg:px-6">
          <div className="flex-1">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Dashboard
            </h2>
            <p className="text-sm text-muted-foreground">
              Welcome back, {displayName}. Here's what's happening today.
            </p>
          </div>

          <div className="flex items-center gap-4">
            {/* Search */}
            <div className="hidden md:block">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <input
                  type="search"
                  placeholder="Search..."
                  className="pl-10 pr-4 py-2 text-sm rounded-md border border-input bg-background hover:bg-accent focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            {/* Notifications */}
            <button className="rounded-full p-2 hover:bg-accent transition-colors">
              <Bell className="h-5 w-5" />
            </button>

            {/* User Menu */}
            <div className="relative">
              <div className="flex items-center gap-2 rounded-md py-2 px-3 hover:bg-accent transition-colors">
                <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center overflow-hidden">
                  <BrandLogo variant="default" size="sm" />
                </div>
                <span className="hidden md:inline text-sm text-foreground">{displayName}</span>
                <ChevronDown className="h-4 w-4" />
                <LogoutButton />
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1">
          <div className="p-6 lg:p-8">{children}</div>
        </main>
      </div>
    </div>
  );
}