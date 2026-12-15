export const metadata = {
  title: {
    default: "GETVNT - Resources",
    description:
      "Access guides, documentation, help center, and other resources to help you get the most out of GETVNT.",
  },
  generator: "GETVNT MVP",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

import { PageShell } from "@/components/landing/PageShell";

export default function ResourcesPage() {
  return (
    <PageShell><div className="min-h-screen bg-background text-foreground py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
            Resources
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-heading">
            Resources
          </h1>
          <p className="mt-4 text-lg text-slate-500 font-sans-body leading-relaxed">
            Access guides, documentation, and help center to get the most out of GETVNT.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: "Guides",
              description: "Step-by-step guides to help you get started with GETVNT features.",
            },
            {
              title: "Documentation",
              description: "Comprehensive API and feature documentation for developers and teams.",
            },
            {
              title: "Help Center",
              description: "Searchable knowledge base with answers to common questions.",
            },
            {
              title: "FAQ",
              description: "Frequently asked questions about GETVNT's features and pricing.",
            },
            {
              title: "Blog",
              description: "Read the latest updates, case studies, and insights from the GETVNT team.",
            },
            {
              title: "Status",
              description: "Real-time status updates for GETVNT's services and uptime.",
            },
          ].map((resource, i) => (
            <div key={resource.title} className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm hover:shadow-md transition-colors">
              <h3 className="text-lg font-semibold text-slate-900 font-heading mb-2">
                {resource.title}
              </h3>
              <p className="text-slate-500 font-sans-body">
                {resource.description}
              </p>
              <a href={`/resources/${kebabCase(resource.title)}`} className="inline-flex items-center mt-4 rounded-full bg-purple/10 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-purple/20 transition-colors">
                View
              </a>
            </div>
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