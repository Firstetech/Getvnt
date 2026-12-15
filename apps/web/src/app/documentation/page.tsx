export const metadata = {
  title: {
    default: "GETVNT - Documentation",
    description: "Comprehensive API and feature documentation for GETVNT, the AI-powered CRM platform.",
  },
  generator: "GETVNT MVP",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

import { PageShell } from "@/components/landing/PageShell";

export default function DocumentationPage() {
  return (
    <PageShell><div className="min-h-screen bg-background text-foreground py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
            Documentation
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-heading">
            Documentation
          </h1>
          <p className="mt-4 text-lg text-slate-500 font-sans-body leading-relaxed">
            Access comprehensive API and feature documentation for GETVNT, the AI-powered CRM platform.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: "API Reference",
              description: "Complete reference for all GETVNT API endpoints and functionality.",
            },
            {
              title: "Feature Guide",
              description: "Learn how to use GETVNT's features with step-by-step guides.",
            },
            {
              title: "Integration Docs",
              description: "Documentation for connecting GETVNT with your existing tools and services.",
            },
            {
              title: "Tutorials",
              description: "Hands-on tutorials to help you build with GETVNT.",
            },
            {
              title: "Changelog",
              description: "Track updates and new features in GETVNT.",
            },
            {
              title: "Data Schema",
              description: "Understand the data structure behind GETVNT's CRM data model.",
            },
          ].map((doc) => (
            <div key={doc.title} className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm hover:shadow-md transition-colors">
              <h3 className="text-lg font-semibold text-slate-900 font-heading mb-2">
                {doc.title}
              </h3>
              <p className="text-slate-500 font-sans-body">
                {doc.description}
              </p>
              <a href={`/docs/${kebabCase(doc.title)}`} className="inline-flex items-center mt-4 rounded-full bg-purple/10 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-purple/20 transition-colors">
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