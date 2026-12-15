export const metadata = {
  title: {
    default: "GETVNT - Help Center",
    description: "Searchable knowledge base with answers to common questions about GETVNT.",
  },
  generator: "GETVNT MVP",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

import { PageShell } from "@/components/landing/PageShell";

export default function HelpCenterPage() {
  return (
    <PageShell><div className="min-h-screen bg-background text-foreground py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
            Help Center
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-heading">
            Help Center
          </h1>
          <p className="mt-4 text-lg text-slate-500 font-sans-body leading-relaxed">
            Search our knowledge base for answers to common questions about GETVNT.
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900 font-heading mb-4">
            Search Help
          </h2>
          <p className="text-slate-500 font-sans-body mb-4">
            Use the search bar below to find answers to common questions about GETVNT.
          </p>
          <form className="mb-6">
            <input
              type="text"
              placeholder="Search for help..."
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-600 shadow-sm focus:border-purple focus:ring-purple focus:shadow-outline"
            />
            <button
              type="submit"
              className="mt-2 w-full rounded-md bg-purple px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-purple/90 transition-colors"
            >
              Search
            </button>
          </form>
          
          <h2 className="text-xl font-semibold text-slate-900 font-heading mb-4">
            Popular Articles
          </h2>
          <ul className="space-y-3">
            <li className="mb-2">
              <a href="/blog" className="text-slate-500 hover:text-purple transition-colors">
                Getting Started with GETVNT
              </a>
            </li>
            <li className="mb-2">
              <a href="/features" className="text-slate-500 hover:text-purple transition-colors">
                How to Use Contact Management
              </a>
            </li>
            <li className="mb-2">
              <a href="/pricing" className="text-slate-500 hover:text-purple transition-colors">
                Understanding Our Pricing Plans
              </a>
            </li>
            <li className="mb-2">
              <a href="/crm" className="text-slate-500 hover:text-purple transition-colors">
                CRM Basics: Managing Contacts
              </a>
            </li>
            <li className="mb-2">
              <a href="/blog" className="text-slate-500 hover:text-purple transition-colors">
                The Future of AI in CRM
              </a>
            </li>
          </ul>
        </div>
      </div>
    </div></PageShell>
  );
}