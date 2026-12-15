import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { PageShell } from "@/components/landing/PageShell";
import { ActionLink } from "@/components/landing/ActionLink";

export function ContentArticle({
  badge,
  title,
  meta,
  excerpt,
  body,
  backHref,
  backLabel,
}: {
  badge: string;
  title: string;
  meta: string;
  excerpt: string;
  body: string[];
  backHref: string;
  backLabel: string;
}) {
  return (
    <PageShell>
      <div className="min-h-screen bg-background text-foreground py-12">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <Link
            href={backHref}
            className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition-colors hover:text-purple"
          >
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </Link>

          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
            {badge}
          </div>
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 font-heading">
            {title}
          </h1>
          <p className="mt-3 text-sm font-medium text-slate-400">{meta}</p>

          <p className="mt-6 text-lg leading-relaxed text-slate-500 font-sans-body">{excerpt}</p>

          <div className="mt-8 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            {body.map((paragraph, index) => (
              <p key={index} className="text-base leading-relaxed text-slate-600 font-sans-body">
                {paragraph}
              </p>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <ActionLink href="/auth/register" variant="primary">
              Start free
              <ArrowRight className="h-4 w-4" />
            </ActionLink>
            <ActionLink href={backHref} variant="secondary">
              {backLabel}
            </ActionLink>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
