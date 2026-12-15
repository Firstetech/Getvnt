import { PageShell } from "@/components/landing/PageShell";

export const metadata = {
  title: {
    default: "GETVNT - Careers",
    description: "Join the GETVNT team. We're hiring engineers, designers, and sales professionals to build the future of AI-powered CRM.",
  },
  generator: "GETVNT MVP",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function CareersPage() {
  return (
    <PageShell>
      <div className="min-h-screen bg-background text-foreground py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
              Join Our Team
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-heading">
              Careers at GETVNT
            </h1>
            <p className="mt-4 text-lg text-slate-500 font-sans-body leading-relaxed">
              We're building the future of AI-powered customer relationship management. Join a distributed team that values craft, simplicity, and impact.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: "Senior Full-Stack Engineer",
                location: "Remote",
                type: "Full-time",
                description: "Help build the core GETVNT platform — Next.js, React, and AI-powered features at scale.",
              },
              {
                title: "Frontend Engineer",
                location: "Remote",
                type: "Full-time",
                description: "Own the user experience — design and build beautiful, performant interfaces our customers love.",
              },
              {
                title: "Product Designer",
                location: "Remote",
                type: "Full-time",
                description: "Shape how teams manage customer relationships with intuitive, AI-enhanced design.",
              },
              {
                title: "Sales Development Representative",
                location: "Remote",
                type: "Full-time",
                description: "Generate pipeline and help businesses discover the value of GETVNT's AI-powered CRM.",
              },
              {
                title: "Customer Success Manager",
                location: "Remote",
                type: "Full-time",
                description: "Ensure our customers get the most out of GETVNT and grow their pipelines with confidence.",
              },
            ].map((job) => (
              <div
                key={job.title}
                className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm hover:-translate-y-1 hover:shadow-md transition-colors"
              >
                <div className="mb-3 flex items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-purple/10 px-2 py-0.5 text-xs font-semibold text-purple font-heading">
                    {job.type}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {job.location}
                  </span>
                </div>
                <h2 className="text-xl font-semibold text-slate-900 font-heading mb-1">
                  {job.title}
                </h2>
                <p className="text-slate-500 font-sans-body leading-relaxed">
                  {job.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-16 text-center">
            <p className="mb-6 text-lg text-slate-500 font-sans-body">
              Don't see a role that fits? We're always interested in great talent.
            </p>
            <a href="/contact" className="inline-flex items-center rounded-full bg-purple px-5 py-2.5 text-sm font-semibold text-purple-foreground shadow-sm shadow-purple/30 hover:bg-purple/90 transition-colors font-heading">
              Say hello
            </a>
          </div>
        </div>
      </div>
    </PageShell>
  );
}