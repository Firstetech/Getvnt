import { PageShell } from "@/components/landing/PageShell";

export const metadata = {
  title: {
    default: "GETVNT - Company",
    description: "Learn about GETVNT — our mission, team, and the AI-powered CRM platform helping businesses grow.",
  },
  generator: "GETVNT MVP",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function CompanyPage() {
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
              GETVNT is building the future of AI-powered customer relationship management. Our mission is to help businesses grow by making CRM simple, powerful, and intelligent.
            </p>
          </div>
        </div>
      </div>
      </PageShell>
  );
}