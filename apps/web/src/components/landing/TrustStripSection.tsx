"use client";

import { Users, Box, Globe, TrendingUp, Layers, Hexagon } from "lucide-react";

const logos = [
  { name: "Acme Corp", icon: Users, iconColor: "text-slate-600" },
  { name: "TechSolutions", icon: Box, iconColor: "text-slate-600" },
  { name: "Global Media", icon: Globe, iconColor: "text-slate-600" },
  { name: "InnovateLab", icon: TrendingUp, iconColor: "text-slate-600" },
  { name: "NextGen", icon: Layers, iconColor: "text-slate-600" },
  { name: "FutureTech", icon: Hexagon, iconColor: "text-slate-600" },
];

export function TrustStripSection() {
  return (
    <section className="bg-white py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
            Trusted by forward-thinking businesses
          </div>
          <h2 className="mb-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-[2.5rem] font-heading">
            Trusted by Industry Leaders
          </h2>
          <p className="mx-auto mb-0 max-w-lg text-lg text-slate-500 font-sans-body">
            Join thousands of businesses using GETVNT to grow their sales.
          </p>
        </div>
        
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-4 lg:gap-x-12 lg:gap-y-6">
          {logos.map((logo) => (
            <div
              key={logo.name}
              className="flex items-center gap-2 rounded-full bg-slate-50 px-5 py-3 transition-all hover:bg-slate-100"
            >
              <logo.icon className={`h-5 w-5 ${logo.iconColor} strokeWidth-1.5`} />
              <span className="text-sm font-semibold tracking-tight text-slate-600 font-heading">
                {logo.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}