export const metadata = {
  title: {
    default: "GETVNT - Guides",
    description: "Step-by-step guides to help you get started with GETVNT features.",
  },
  generator: "GETVNT MVP",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

import { PageShell } from "@/components/landing/PageShell";

export default function GuidesPage() {
  return (
    <PageShell><div className="min-h-screen bg-background text-foreground py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
            Guides
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-heading">
            Guides
          </h1>
          <p className="mt-4 text-lg text-slate-500 font-sans-body leading-relaxed">
            Step-by-step guides to help you get started with GETVNT features.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: "Getting Started",
              description: "Beginner's guide to setting up your GETVNT account and exploring core features.",
            },
            {
              title: "Contact Management",
              description: "Learn how to manage your contacts and leads effectively.",
            },
            {
              title: "Lead Qualification",
              description: "Master AI-powered lead scoring and qualification techniques.",
            },
            {
              title: "Sales Pipeline",
              description: "Build and optimize your sales pipeline with GETVNT's visual tools.",
            },
            {
              title: "Automation",
              description: "Set up automated workflows to save time and improve efficiency.",
            },
            {
              title: "Integrations",
              description: "Connect GETVNT with your existing tools and services.",
            },
          ].map((guide) => (
            <article
              key={guide.title}
              className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm hover:shadow-md transition-colors"
            >
              <h3 className="text-lg font-semibold text-slate-900 font-heading mb-2">
                {guide.title}
              </h3>
              <p className="text-slate-500 font-sans-body">
                {guide.description}
              </p>
              <a href={`/guides/${kebabCase(guide.title)}`} className="inline-flex items-center mt-4 rounded-full bg-purple/10 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-purple/20 transition-colors">
                View Guide
              </a>
            </article>
          ))}
        </div>
      </div>
    </div></PageShell>
  );
}

function kebabCase(str: string) {
  return str
    .replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())
    .replace(/^[- ]+|[- ]+$/g, '')
    .toLowerCase();
}