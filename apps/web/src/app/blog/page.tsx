export const metadata = {
  title: {
    default: "GETVNT - Blog",
    description:
      "Read the latest updates, case studies, and insights from the GETVNT team — the AI-powered CRM platform.",
  },
  generator: "GETVNT MVP",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

import { PageShell } from "@/components/landing/PageShell";

export default function BlogPage() {
  return (
    <PageShell><div className="min-h-screen bg-background text-foreground py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
            Latest Updates
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-heading">
            Blog
          </h1>
          <p className="mt-4 text-lg text-slate-500 font-sans-body leading-relaxed">
            Get the latest updates from the GETVNT team — including product announcements, case studies,
            technical deep dives, and more.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: "Introducing GETVNT AI",
              date: "2026-01-15",
              excerpt:
                "How our new AI features are revolutionizing lead qualification and pipeline management for modern sales teams.",
            },
            {
              title: "The Future of CRM",
              date: "2025-12-03",
              excerpt:
                "Why AI is the next frontier for customer relationship management and how GETVNT is leading the charge.",
            },
            {
              title: "How to Build a High-Performing Sales Pipeline",
              date: "2025-11-18",
              excerpt:
                "Step-by-step guide to designing and optimizing your sales pipeline with GETVNT's AI-powered features.",
            },
            {
              title: "Case Study: Acme Corp",
              date: "2025-10-22",
              excerpt:
                "How Acme Corp increased their conversion rate by 35% using GETVNT's AI-powered lead scoring.",
            },
            {
              title: "Integrating GETVNT with Your Existing Tools",
              date: "2025-09-10",
              excerpt:
                "Step-by-step guide to connecting GETVNT with your existing tech stack — from Slack to Gmail.",
            },
            {
              title: "5 Ways AI Transforms Customer Relationship Management",
              date: "2025-08-05",
              excerpt:
                "Explore the practical ways AI is transforming how businesses build and maintain customer relationships.",
            },
          ].map((post) => (
            <article
              key={post.title}
              className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm hover:shadow-md transition-colors"
            >
              <div className="flex items-center gap-2 mb-3">
                <time className="text-xs font-medium text-slate-500">
                  {post.date}
                </time>
                <span className="text-xs font-medium text-slate-500">
                  •
                </span>
              </div>
              <h2 className="text-lg font-semibold text-slate-900 font-heading mb-2">
                {post.title}
              </h2>
              <p className="text-slate-500 font-sans-body leading-relaxed">
                {post.excerpt}
              </p>
              <a href="/blog/{post.title | kebabCase}" className="inline-flex items-center mt-4 rounded-full bg-purple/10 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-purple/20 transition-colors">
                Read more
              </a>
            </article>
          ))}
        </div>
      </div>
    </div></PageShell>
  );
}

// Helper function for kebabCase
function kebabCase(str: string) {
  return str
    .replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())
    .replace(/^[- ]+|[- ]+$/g, '')
    .toLowerCase();
}