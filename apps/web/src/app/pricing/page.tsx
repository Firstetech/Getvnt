export const metadata = {
  title: {
    default: "GETVNT - Pricing",
    description:
      "Simple, transparent pricing for GETVNT's AI-powered CRM. Choose the plan that fits your business.",
  },
  generator: "GETVNT MVP",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

import { PageShell } from "@/components/landing/PageShell";

export default function PricingPage() {
  return (
    <PageShell><div className="min-h-screen bg-background text-foreground py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
            Flexible Plans
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-heading">
            Simple, Transparent Pricing
          </h1>
          <p className="mt-4 text-lg text-slate-500 font-sans-body leading-relaxed">
            Choose the plan that fits your business. No hidden fees, no
            surprises. Cancel anytime.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              name: "Starter",
              tagline: "For small teams",
              price: "$29",
              unit: "/mo",
              features: [
                "Up to 1K leads",
                "Basic CRM",
                "Email support",
                "CRM automation",
                "Lead tracking",
              ],
              cta: "Get Started",
              popular: false,
            },
            {
              name: "Growth",
              tagline: "For growing businesses",
              price: "$79",
              unit: "/mo",
              features: [
                "Up to 10K leads",
                "Advanced automation",
                "Priority support",
                "AI insights",
                "Custom workflows",
              ],
              cta: "Start Free Trial",
              popular: true,
            },
            {
              name: "Professional",
              tagline: "For scale-ups",
              price: "$149",
              unit: "/mo",
              features: [
                "Unlimited leads",
                "AI-powered insights",
                "Dedicated support",
                "Advanced analytics",
                "Custom reports",
              ],
              cta: "Get Started",
              popular: false,
            },
            {
              name: "Enterprise",
              tagline: "For large organizations",
              price: "Custom",
              unit: "",
              features: [
                "Custom solutions",
                "Dedicated deployment",
                "24/7 support",
                "Onboarding",
                "Account management",
              ],
              cta: "Contact Sales",
              popular: false,
            },
          ].map((plan) => (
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

              <h3 className="text-lg font-semibold text-slate-900 font-heading mb-1">
                {plan.name}
              </h3>
              <p className="text-sm text-slate-500 font-sans-body mb-6">
                {plan.tagline}
              </p>

              <div className="my-2 flex items-baseline gap-1 mb-6">
                <span className="font-bold text-slate-900 text-3xl font-heading">
                  {plan.price}
                </span>
                {plan.unit && (
                  <span className="text-sm text-slate-400 font-sans-body">
                    {plan.unit}
                  </span>
                )}
              </div>

              <ul className="space-y-2 mb-6">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-slate-600 font-sans-body">
                    <span className="mt-0.5 h-4 w-4 flex-shrink-0 text-purple">
                      ✓
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>

              <a
                href="/auth/register"
                className={`mt-auto inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold transition-all ${
                  plan.popular
                    ? "bg-purple text-purple-foreground shadow-md shadow-purple/20 hover:bg-purple/90 font-heading"
                    : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 font-heading"
                }`}
              >
                {plan.cta}
              </a>
            </div>
          ))}
        </div>
      </div>
    </div></PageShell>
  );
}
