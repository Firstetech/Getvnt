import { PageShell } from "@/components/landing/PageShell";
import { Filter } from "lucide-react";

export const metadata = {
  title: {
    default: "GETVNT - CRM",
    description: "AI-powered customer relationship management — organize contacts, track deals, and automate your sales process.",
  },
  generator: "GETVNT MVP",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function CrmPage() {
  return (
    <PageShell>
      <div className="min-h-screen bg-background text-foreground py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
              Customer Relationship Management
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-heading">
              Your CRM, reimagined with AI
            </h1>
            <p className="mt-4 text-lg text-slate-500 font-sans-body">
              Manage contacts, track deals, automate workflows, and gain insights with AI-powered intelligence.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: "Contact Management",
                description:
                  "Unified profiles for every lead and customer — track interactions, notes, and history in one place.",
              },
              {
                title: "Lead Management",
                description:
                  "Track and nurture leads through the entire sales journey with customizable stages and automated follow-ups.",
              },
              {
                title: "Deal Management",
                description:
                  "Visualize and manage your sales pipeline with stage tracking, deal scoring, and forecasting.",
              },
              {
                title: "Sales Automation",
                description:
                  "Automate repetitive tasks like follow-ups, task creation, and lead routing to save time and increase efficiency.",
              },
              {
                title: "Analytics & Reporting",
                description:
                  "Track performance metrics, conversion rates, and revenue forecasts with AI-powered insights.",
              },
              {
                title: "Integrations",
                description:
                  "Connect with your favorite tools like Slack, Gmail, Zapier, and webhooks to sync data seamlessly.",
              },
            ].map((feature, i) => (
              <div
                key={feature.title}
                className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm hover:-translate-y-1 hover:border-purple/20 hover:shadow-md transition-colors"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple/10 shadow-md group-hover:shadow-lg transition-shadow">
                  <Filter className="h-5 w-5" strokeWidth={1.5} />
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
        </div>
      </div>
    </PageShell>
  );
}