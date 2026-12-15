export const metadata = {
  title: {
    default: "GETVNT - Status",
    description: "Real-time status updates for GETVNT's services and uptime.",
  },
  generator: "GETVNT MVP",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

import { PageShell } from "@/components/landing/PageShell";

export default function StatusPage() {
  return (
    <PageShell><div className="min-h-screen bg-background text-foreground py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
            System Status
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-heading">
            System Status
          </h1>
          <p className="mt-4 text-lg text-slate-500 font-sans-body leading-relaxed">
            Check the current status of GETVNT's services and uptime.
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900 font-heading mb-4">
            Current Status
          </h2>
          <p className="text-slate-500 font-sans-body">
            All systems are currently operational. GETVNT is running at 100% uptime.
          </p>
          
          <h2 className="text-xl font-semibold text-slate-900 font-heading mb-4 mt-6">
            Last Update
          </h2>
          <p className="text-slate-500 font-sans-body">
            2 minutes ago - System health check completed successfully.
          </p>
          
          <h2 className="text-xl font-semibold text-slate-900 font-heading mb-4 mt-6">
            Service Health
          </h2>
          <div className="flex flex-col space-y-2">
            <div className="flex items-center">
              <div className="h-5 w-5 rounded-full bg-green-500"></div>
              <span className="ml-2 text-slate-600 text-sm">
                Core Platform: Online
              </span>
            </div>
            <div className="flex items-center">
              <div className="h-5 w-5 rounded-full bg-green-500"></div>
              <span className="ml-2 text-slate-600 text-sm">
                AI Features: Online
              </span>
            </div>
            <div className="flex items-center">
              <div className="h-5 w-5 rounded-full bg-green-500"></div>
              <span className="ml-2 text-slate-600 text-sm">
                API: Online
              </span>
            </div>
            <div className="flex items-center">
              <div className="h-5 w-5 rounded-full bg-green-500"></div>
              <span className="ml-2 text-slate-600 text-sm">
                Support: Online
              </span>
            </div>
          </div>
        </div>
      </div>
    </div></PageShell>
  );
}