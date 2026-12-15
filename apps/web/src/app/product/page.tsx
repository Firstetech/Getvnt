import { PageShell } from "@/components/landing/PageShell";
import { Layers } from "lucide-react";

export const metadata = {
  title: {
    default: "GETVNT - Product",
    description: "Explore GETVNT's AI-powered CRM platform — the tools and capabilities your sales team needs to close more deals, faster.",
  },
  generator: "GETVNT MVP",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function ProductPage() {
  return (
    <PageShell>
      <div className="min-h-screen bg-background text-foreground py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
              Product
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-heading">
              Everything you need to win more deals
            </h1>
            <p className="mt-4 text-lg text-slate-500 font-sans-body">
              From lead capture to closed-won — one platform, AI-powered insights, and automated workflows that keep your pipeline moving.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: "AI Lead Scoring",
                description:
                  "Automatically surface your hottest prospects with AI-powered lead scoring based on behavior, engagement, and firmographics.",
              },
              {
                title: "Contact Management",
                description:
                  "Unified profiles for every lead and customer — track interactions, notes, and history in one place.",
              },
              {
                title: "Sales Pipeline",
                description:
                  "Visualize and manage your sales pipeline with stage tracking, deal scoring, and revenue forecasting.",
              },
              {
                title: "Workflow Automation",
                description:
                  "Automate follow-ups, task creation, and lead routing so nothing falls through the cracks.",
              },
              {
                title: "Integrations",
                description:
                  "Connect GETVNT with Slack, Gmail, Zapier, and webhooks to sync data across your stack.",
              },
              {
                title: "Analytics & Reporting",
                description:
                  "Track conversion rates, rep performance, and revenue forecasts with AI-powered insights.",
              },
            ].map((feature, i) => (
              <div
                key={feature.title}
                className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm hover:-translate-y-1 hover:border-purple/20 hover:shadow-md transition-colors"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple/10 shadow-md group-hover:shadow-lg transition-shadow">
                  <Layers className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="mb-2 text-base font-semibold text-slate-900 transition-colors group-hover:text-purple font-heading">
                    {feature.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-500 font-sans-body">
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-20 text-center">
            <a
              href="/auth/register"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-purple px-8 py-3 text-sm font-semibold text-white shadow-sm shadow-purple/30 transition-colors hover:bg-purple/90 font-heading"
            >
              Start free trial
            </a>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
