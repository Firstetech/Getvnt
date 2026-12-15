export const metadata = {
  title: {
    default: "GETVNT - Legal",
    description: "Legal information, terms, and policies for GETVNT users and partners.",
  },
  generator: "GETVNT MVP",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

import { PageShell } from "@/components/landing/PageShell";

export default function LegalPage() {
  return (
    <PageShell><div className="min-h-screen bg-background text-foreground py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
            Legal
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-heading">
            Legal
          </h1>
          <p className="mt-4 text-lg text-slate-500 font-sans-body leading-relaxed">
            GETVNT provides comprehensive legal information to ensure transparency and trust with our users.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: "Privacy Policy",
              description: "Our commitment to protecting your data and privacy.",
            },
            {
              title: "Terms of Service",
              description: "The terms and conditions governing the use of GETVNT services.",
            },
            {
              title: "Cookie Policy",
              description: "How we use cookies and similar technologies on our platform.",
            },
            {
              title: "Data Processing Agreement",
              description: "Terms for businesses using GETVNT to process customer data.",
            },
            {
              title: "Security Policy",
              description: "Our approach to securing your data and systems.",
            },
            {
              title: "Compliance",
              description: "Certifications and compliance with industry standards.",
            },
          ].map((section) => (
            <div key={section.title} className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm hover:shadow-md transition-colors">
              <h3 className="text-lg font-semibold text-slate-900 font-heading mb-2">
                {section.title}
              </h3>
              <p className="text-slate-500 font-sans-body">
                {section.description}
              </p>
              <a href={`/legal/${kebabCase(section.title)}`} className="inline-flex items-center mt-4 rounded-full bg-purple/10 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-purple/20 transition-colors">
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