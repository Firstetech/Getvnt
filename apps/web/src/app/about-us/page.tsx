import { PageShell } from "@/components/landing/PageShell";

export const metadata = {
  title: {
    default: "GETVNT - About Us",
    description: "Learn about GETVNT's story, mission, and the team behind the AI-powered CRM platform.",
  },
  generator: "GETVNT MVP",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function AboutUsPage() {
  return (
    <PageShell>
      <div className="min-h-screen bg-background text-foreground py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
              About GETVNT
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-heading">
              About GETVNT
            </h1>
            <p className="mt-4 text-lg text-slate-500 font-sans-body leading-relaxed">
              GETVNT is an AI-powered CRM and lead capture platform designed to help businesses manage their customer relationships and grow their pipeline.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm hover:-translate-y-1 hover:shadow-md transition-colors">
              <h2 className="text-xl font-semibold text-slate-900 font-heading mb-3">
                Our Mission
              </h2>
              <p className="mt-3 text-slate-500 font-sans-body leading-relaxed">
                To empower businesses with AI-driven tools that streamline sales, automate repetitive tasks, and help teams focus on what matters most: building meaningful customer relationships.
              </p>
            </div>

            <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm hover:-translate-y-1 hover:shadow-md transition-colors">
              <h2 className="text-xl font-semibold text-slate-900 font-heading mb-3">
                What We Build
              </h2>
              <ul className="mt-3 space-y-2 text-slate-500 font-sans-body">
                <li className="pb-2 border-b border-slate-200 last:border-0">
                  AI-powered lead capture and qualification
                </li>
                <li className="pb-2 border-b border-slate-200 last:border-0">
                  Visual pipeline management
                </li>
                <li className="pb-2 border-b border-slate-200 last:border-0">
                  Automated follow-ups and nurturing
                </li>
                <li className="pb-2 border-b border-slate-200 last:border-0">
                  Integrated communication tools
                </li>
              </ul>
            </div>

            <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm hover:-translate-y-1 hover:shadow-md transition-colors">
              <h2 className="text-xl font-semibold text-slate-900 font-heading mb-3">
                Get Started
              </h2>
              <p className="mt-3 text-lg text-slate-500 font-sans-body leading-relaxed">
                Create your free account and start managing your customer relationships in minutes.
              </p>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}