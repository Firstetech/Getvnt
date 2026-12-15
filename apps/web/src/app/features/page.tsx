import { PageShell } from "@/components/landing/PageShell";
import { Users } from "lucide-react";

export const metadata = {
  title: {
    default: "GETVNT - Features",
    description:
      "Everything you need to capture, qualify, and close leads faster — AI-powered CRM built for modern sales teams.",
  },
  generator: "GETVNT MVP",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function FeaturesPage() {
  return (
    <PageShell>
      <div className="min-h-screen bg-background text-foreground py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
              Product Features
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-heading">
              Powerful tools to grow your pipeline
            </h1>
            <p className="mt-4 text-lg text-slate-500 font-sans-body">
              GETVNT combines contact management, lead qualification, pipeline tracking, and AI-powered automation into one modern CRM.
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
                title: "AI Lead Qualification",
                description:
                  "Automatically score and route inbound leads with AI, so your team focuses on the best opportunities first.",
              },
              {
                title: "Sales Pipeline",
                description:
                  "Visual Kanban pipeline to move deals from prospect to close, with stage tracking and forecasting.",
              },
              {
                title: "Automation & Workflows",
                description:
                  "Automate follow-ups, task creation, and lead routing with custom rules and triggers.",
              },
              {
                title: "Deal Management",
                description:
                  "Track deal value, close dates, and win probability across your entire sales team.",
              },
              {
                title: "Integrations",
                description:
                  "Connect Slack, Gmail, Zapier, and webhooks to sync GETVNT with your existing stack.",
              },
            ].map((feature, i) => (
              <div
                key={feature.title}
                className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm hover:-translate-y-1 hover:border-purple/20 hover:shadow-md transition-colors"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple/10 shadow-md group-hover:shadow-lg transition-shadow">
                  <Users className="h-5 w-5" strokeWidth={1.5} />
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