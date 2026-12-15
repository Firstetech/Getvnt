"use client";

import { Users, Filter, BarChart3, Zap, TrendingUp, Puzzle, UserCheck, Lock } from "lucide-react";

const features = [
  {
    icon: Users,
    title: "Contact Management",
    desc: "Organize and manage all your contacts in one place.",
    tone: "bg-purple-100 text-purple-600",
  },
  {
    icon: Filter,
    title: "Lead Qualification",
    desc: "Use AI to automatically qualify and score your leads.",
    tone: "bg-sky-100 text-sky-600",
  },
  {
    icon: BarChart3,
    title: "Sales Pipeline",
    desc: "Visualize and manage your sales pipeline with ease.",
    tone: "bg-emerald-100 text-emerald-600",
  },
  {
    icon: Zap,
    title: "Automation",
    desc: "Automate follow-ups and never miss an opportunity.",
    tone: "bg-amber-100 text-amber-600",
  },
  {
    icon: TrendingUp,
    title: "Advanced Analytics",
    desc: "Track performance and make data-driven decisions.",
    tone: "bg-indigo-100 text-indigo-600",
  },
  {
    icon: Puzzle,
    title: "Integrations",
    desc: "Connect with your favorite tools and expand your workflow.",
    tone: "bg-teal-100 text-teal-600",
  },
  {
    icon: UserCheck,
    title: "Team Collaboration",
    desc: "Work together on deals and close more deals as a team.",
    tone: "bg-fuchsia-100 text-fuchsia-600",
  },
  {
    icon: Lock,
    title: "Enterprise Ready",
    desc: "Built for security, scale, and dedicated deployment.",
    tone: "bg-rose-100 text-rose-600",
  },
];

export function FeaturesSection() {
  return (
    <section className="bg-white pb-20 pt-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-16 text-center">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
            Powerful Features
          </div>
          <h2 className="mb-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-[2.5rem] font-heading">
            Everything You Need to Grow
          </h2>
          <p className="mx-auto mb-0 max-w-lg text-lg text-slate-500 font-sans-body">
            A complete CRM platform for modern businesses with AI-powered insights and automation.
          </p>
        </div>

        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="group flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-purple/20 hover:shadow-lg"
            >
              <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${feature.tone} shadow-md group-hover:shadow-lg transition-shadow`}>
                <feature.icon className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <div>
                <h3 className="mb-2 text-base font-semibold text-slate-900 transition-colors group-hover:text-purple font-heading">
                  {feature.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-500 font-sans-body">{feature.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}