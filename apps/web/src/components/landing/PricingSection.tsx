"use client";

import Link from "next/link";
import { Check } from "lucide-react";

const plans = [
  {
    name: "Starter",
    tagline: "For small teams",
    price: "$29",
    unit: "/mo",
    features: ["Up to 1K leads", "Basic CRM", "Email support", "CRM automation", "Lead tracking"],
    cta: "Get Started",
    popular: false,
  },
  {
    name: "Growth",
    tagline: "For growing businesses",
    price: "$79",
    unit: "/mo",
    features: ["Up to 10K leads", "Advanced automation", "Priority support", "AI insights", "Custom workflows"],
    cta: "Start Free Trial",
    popular: true,
  },
  {
    name: "Professional",
    tagline: "For scale-ups",
    price: "$149",
    unit: "/mo",
    features: ["Unlimited leads", "AI-powered insights", "Dedicated support", "Advanced analytics", "Custom reports"],
    cta: "Get Started",
    popular: false,
  },
  {
    name: "Enterprise",
    tagline: "For large organizations",
    price: "Custom",
    unit: "",
    features: ["Custom solutions", "Dedicated deployment", "24/7 support", "Onboarding", "Account management"],
    cta: "Contact Sales",
    popular: false,
  },
];

export function PricingSection() {
  return (
    <section className="bg-[#faf6ff] py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-16 text-center">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
            Flexible Plans
          </div>
          <h2 className="mb-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-[2.5rem] font-heading">
            Simple, Transparent Pricing
          </h2>
          <p className="mx-auto mb-0 max-w-lg text-lg text-slate-500 font-sans-body">
            Choose the plan that fits your business. No hidden fees, no surprises.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`relative flex flex-col rounded-2xl bg-white p-6 transition-all duration-300 ${
                plan.popular
                  ? "border-2 border-purple shadow-xl shadow-purple/10"
                  : "border border-slate-200 shadow-sm shadow-slate-900/[0.03] hover:shadow-md"
              }`}
            >
              {plan.popular && (
                <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-purple px-3 py-0.5 text-xs font-bold uppercase tracking-wide text-purple-foreground font-heading">
                  Most Popular
                </span>
              )}
              
              <h3 className="text-lg font-semibold text-slate-900 font-heading">{plan.name}</h3>
              <p className="mt-1 text-sm text-slate-500 font-sans-body">{plan.tagline}</p>
              
              <div className="my-6 flex items-baseline gap-1">
                <span className="font-bold text-slate-900 text-3xl font-heading">{plan.price}</span>
                {plan.unit && <span className="text-sm text-slate-400 font-sans-body">{plan.unit}</span>}
              </div>
              
              <ul className="mb-6 space-y-2">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2 text-sm text-slate-600 font-sans-body"
                  >
                    <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-purple strokeWidth-2" />
                    {feature}
                  </li>
                ))}
              </ul>
              
              <Link
                href={plan.name === "Enterprise" ? "#faq" : "/auth/register"}
                className={`mt-auto inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold transition-all ${
                  plan.popular
                    ? "bg-purple text-purple-foreground shadow-md shadow-purple/20 hover:bg-purple/90 font-heading"
                    : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 font-heading"
                }`}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}