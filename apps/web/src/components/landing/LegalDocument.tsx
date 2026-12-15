import { PageShell } from "@/components/landing/PageShell";
import { PageHero } from "@/components/landing/PageHero";

export type LegalSection = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
};

export function LegalDocument({
  badge,
  title,
  subtitle,
  updated,
  sections,
}: {
  badge: string;
  title: string;
  subtitle: string;
  updated: string;
  sections: LegalSection[];
}) {
  return (
    <PageShell>
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-16">
        <PageHero badge={badge} title={title} subtitle={subtitle} />

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
          <p className="text-sm text-slate-400 font-sans-body">Last updated: {updated}</p>

          <div className="mt-8 space-y-8">
            {sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-lg font-semibold text-slate-900 font-heading">
                  {section.heading}
                </h2>
                {section.paragraphs?.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="mt-3 text-[15px] leading-relaxed text-slate-600 font-sans-body"
                  >
                    {paragraph}
                  </p>
                ))}
                {section.bullets && (
                  <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-slate-600 font-sans-body">
                    {section.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <p className="mt-10 border-t border-slate-100 pt-6 text-sm leading-relaxed text-slate-500 font-sans-body">
            Questions about this document? Email{" "}
            <a href="mailto:legal@getvnt.com" className="font-medium text-purple hover:underline">
              legal@getvnt.com
            </a>{" "}
            and our team will respond within one business day.
          </p>
        </div>
      </div>
    </PageShell>
  );
}