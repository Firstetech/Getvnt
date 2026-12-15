import { PageShell } from "@/components/landing/PageShell";
import { Zap } from "lucide-react";

export const metadata = {
  title: {
    default: "GETVNT - Integrations",
    description: "Connect GETVNT with your favorite tools to sync data and automate your workflow.",
  },
  generator: "GETVNT MVP",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function IntegrationsPage() {
  return (
    <PageShell>
      <div className="min-h-screen bg-background text-foreground py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
              Integrations
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-heading">
              Connect your favourite tools
            </h1>
            <p className="mt-4 text-lg text-slate-500 font-sans-body">
              Sync GETVNT with your favourite tools — Slack, Gmail, Zapier, and webhooks — so your data stays where it belongs.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: "Slack",
                category: "Communication",
                description: "Get real-time notifications for new leads, deal updates, and reminders directly in Slack.",
                connected: true,
              },
              {
                title: "Gmail",
                category: "Email",
                description: "Sync emails and track communication history with contacts without leaving GETVNT.",
                connected: true,
              },
              {
                title: "Zapier",
                category: "Automation",
                description: "Automate workflows across thousands of apps with no-code Zapier integrations.",
                connected: false,
              },
              {
                title: "Webhooks",
                category: "Developer",
                description: "Send real-time event data to your own systems via secure webhook endpoints.",
                connected: false,
              },
              {
                title: "Google Calendar",
                category: "Calendar",
                description: "Schedule meetings and sync deal reminders directly to your Google Calendar.",
                connected: false,
              },
              {
                title: "Microsoft Teams",
                category: "Communication",
                description: "Share CRM updates and notifications with your team in Microsoft Teams channels.",
                connected: false,
              },
            ].map((integration) => (
              <div
                key={integration.title}
                className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm hover:-translate-y-1 hover:border-purple/20 hover:shadow-md transition-colors"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-100 shadow-md group-hover:shadow-lg transition-shadow">
                  <Zap className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="inline-flex items-center rounded-md bg-purple/10 px-2 py-0.5 text-[10px] font-semibold text-purple uppercase tracking-tighter">
                      {integration.category}
                    </span>
                    {integration.connected && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-green-100 text-green-600">
                        <span className="text-[10px]">Connected</span>
                      </span>
                    )}
                  </div>
                  <h3 className="mb-2 text-base font-semibold text-slate-900 font-heading">{integration.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-500 font-sans-body">{integration.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageShell>
  );
}
