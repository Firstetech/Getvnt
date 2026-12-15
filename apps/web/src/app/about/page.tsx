export const metadata = {
  title: {
    default: "GETVNT - About",
    description: "One Platform. Every Customer Relationship. More Opportunities.",
  },
  generator: "GETVNT MVP",
};

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background text-foreground py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-heading">
            About GETVNT
          </h1>
          <p className="mt-4 text-lg text-slate-500 font-sans-body leading-relaxed">
            GETVNT is an AI-powered CRM and lead capture platform designed to help
            businesses manage their customer relationships and grow their pipeline.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <div>
            <h2 className="text-xl font-semibold text-slate-900 font-heading">Our Mission</h2>
            <p className="mt-3 text-slate-500 font-sans-body leading-relaxed">
              To empower businesses with AI-driven tools that streamline sales,
              automate repetitive tasks, and help teams focus on what matters most:
              building meaningful customer relationships.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-slate-900 font-heading">Features</h2>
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

          <div>
            <h2 className="text-xl font-semibold text-slate-900 font-heading">Get Started</h2>
            <p className="mt-3 text-slate-500 font-sans-body leading-relaxed">
              Create your free account and start managing your customer relationships
              in minutes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}