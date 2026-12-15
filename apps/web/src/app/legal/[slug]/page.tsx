import { notFound } from "next/navigation";

import { ContentArticle } from "@/components/landing/ContentArticle";
import { findBySlug, legalEntries } from "@/lib/content/site-content";

export function generateStaticParams() {
  return legalEntries.map((entry) => ({ slug: entry.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entry = findBySlug(legalEntries, slug);
  return {
    title: entry ? `${entry.title} - GETVNT` : "Legal - GETVNT",
    description: entry?.excerpt ?? "GETVNT legal information.",
  };
}

export default async function LegalArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entry = findBySlug(legalEntries, slug);
  if (!entry) notFound();

  return (
    <ContentArticle
      badge="Legal"
      title={entry.title}
      meta={entry.date}
      excerpt={entry.excerpt}
      body={entry.body}
      backHref="/legal"
      backLabel="Back to legal"
    />
  );
}
